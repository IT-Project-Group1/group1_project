"use client";
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { getDemoServices } from "@/lib/firebase/client";
import { useAccount } from "@/features/authentication";
export function useNotifications() {
  const account = useAccount(), uid = account.session?.id;
  const [state, setState] = useState({ uid: "", unread: 0, revision: 0 });
  useEffect(() => {
    if (!uid || account.session?.role !== "organiser") return;
    return onSnapshot(query(collection(getDemoServices().db, "givingNotifications", uid, "items"), where("status", "==", "pending")), snapshot => {
      setState(previous => ({ uid, unread: snapshot.docs.filter(row => row.data().read !== true).length, revision: previous.revision + 1 }));
    }, () => setState(previous => ({ uid, unread: 0, revision: previous.revision + 1 })));
  }, [uid, account.session?.role]);
  return { unread: state.uid === uid ? state.unread : 0, revision: state.uid === uid ? state.revision : 0 };
}
