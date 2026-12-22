-- PREPARATION ONLY. Run AFTER the approved migration in the testing project.
-- Uses a temporary synthetic grant and rolls back; creates NO storage objects.
-- Tests helper scope/metadata, not gateway JWT verification or actual uploads.
begin;
insert into public.upload_grants
  (id, owner_uid, bucket_id, object_name, content_type, max_bytes, expires_at)
values ('verification-upload-grant', 'verification-student', 'project-images',
        'verification-proposal/verification-grant.webp', 'image/webp', 512000, now() + interval '10 minutes');

select set_config('request.jwt.claims', '{"iss":"https://securetoken.google.com/group1-testing","aud":"group1-testing","sub":"verification-student","role":"authenticated","app_role":"participant"}', true);
do $$
begin
  if not public.has_upload_grant('project-images', 'verification-proposal/verification-grant.webp', '{"mimetype":"image/webp","contentLength":450000}') then raise exception 'Pre-upload permission probe rejected'; end if;
  if not public.has_upload_grant('project-images', 'verification-proposal/verification-grant.webp', '{"mimetype":"image/webp","size":450000}') then raise exception 'Completed-object metadata rejected'; end if;
  if public.has_upload_grant('project-images', 'verification-proposal/verification-grant.webp', '{"mimetype":"image/webp","size":600000,"contentLength":450000}') then raise exception 'Actual size must take precedence'; end if;
  if public.has_upload_grant('project-images', 'verification-proposal/verification-grant.webp', '{"mimetype":"image/webp"}') then raise exception 'Missing length accepted'; end if;
  if public.has_upload_grant('project-images', 'verification-proposal/verification-grant.webp', '{"mimetype":"image/webp","size":"invalid"}') then raise exception 'Malformed length accepted'; end if;
  if public.has_upload_grant('project-images', 'verification-proposal/verification-grant.webp', '{"mimetype":"application/pdf","size":450000}') then raise exception 'Wrong MIME accepted'; end if;
  if public.has_upload_grant('project-images', 'another-proposal/verification-grant.webp', '{"mimetype":"image/webp","size":450000}') then raise exception 'Wrong path accepted'; end if;
end $$;

select set_config('request.jwt.claims', '{"iss":"https://securetoken.google.com/group1-testing","aud":"group1-testing","sub":"other-student","role":"authenticated","app_role":"participant"}', true);
do $$ begin
  if public.has_upload_grant('project-images', 'verification-proposal/verification-grant.webp', '{"mimetype":"image/webp","size":450000}') then raise exception 'Different owner accepted'; end if;
end $$;
select set_config('request.jwt.claims', '{"iss":"https://securetoken.google.com/group1-testing","aud":"group1-testing","sub":"verification-student","role":"authenticated","app_role":"applicant"}', true);
do $$ begin
  if public.has_upload_grant('project-images', 'verification-proposal/verification-grant.webp', '{"mimetype":"image/webp","size":450000}') then raise exception 'Applicant accepted'; end if;
end $$;
select set_config('request.jwt.claims', '{"iss":"https://securetoken.google.com/group1-testing","aud":"group1-testing","sub":"verification-student","role":"authenticated","app_role":"participant"}', true);
update public.upload_grants set expires_at = now() - interval '1 minute' where id = 'verification-upload-grant';
do $$ begin
  if public.has_upload_grant('project-images', 'verification-proposal/verification-grant.webp', '{"mimetype":"image/webp","size":450000}') then raise exception 'Expired grant accepted'; end if;
end $$;
rollback;
-- If the SQL editor stops on an assertion error, issue ROLLBACK explicitly.
