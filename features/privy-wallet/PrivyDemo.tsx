"use client";

import { useEffect, useState } from "react";
import { PrivyProvider, usePrivy, useWallets } from "@privy-io/react-auth";
import { createPublicClient, formatEther, http } from "viem";
import { sepolia } from "viem/chains";
import { Button, Card } from "@/components/brand";

export interface PrivyDemoLabels {
  login: string;
  logout: string;
  address: string;
  balance: string;
  creating: string;
  faucet: string;
}

const publicClient = createPublicClient({ chain: sepolia, transport: http() });

function WalletPanel({ labels }: { labels: PrivyDemoLabels }) {
  const { ready, authenticated, login, logout } = usePrivy();
  const { wallets, ready: walletsReady } = useWallets();
  const [balance, setBalance] = useState<string | null>(null);

  const address = wallets.find((w) => w.walletClientType === "privy")?.address ?? wallets[0]?.address;

  useEffect(() => {
    if (!address) return;
    let cancelled = false;
    publicClient
      .getBalance({ address: address as `0x${string}` })
      .then((wei) => {
        if (!cancelled) setBalance(formatEther(wei));
      })
      .catch(() => {
        if (!cancelled) setBalance(null);
      });
    return () => {
      cancelled = true;
    };
  }, [address]);

  if (!ready) return null;

  if (!authenticated) {
    return <Button onClick={login}>{labels.login}</Button>;
  }

  return (
    <Card accent="yellow" className="grid gap-3">
      {!walletsReady || !address ? (
        <p className="m-0">{labels.creating}</p>
      ) : (
        <>
          <div>
            <p className="oc-eyebrow m-0">{labels.address}</p>
            <code className="break-all">{address}</code>
          </div>
          <div>
            <p className="oc-eyebrow m-0">{labels.balance}</p>
            <p className="m-0">{balance ?? "..."}</p>
          </div>
          <p className="oc-hint m-0">{labels.faucet}</p>
        </>
      )}
      <div>
        <Button variant="secondary" onClick={() => void logout()}>
          {labels.logout}
        </Button>
      </div>
    </Card>
  );
}

/** Embedded wallet on Ethereum Sepolia (testnet). Mount only when an app id is configured. */
export function PrivyDemo({ appId, labels }: { appId: string; labels: PrivyDemoLabels }) {
  return (
    <PrivyProvider
      appId={appId}
      config={{
        loginMethods: ["email"],
        defaultChain: sepolia,
        supportedChains: [sepolia],
        embeddedWallets: { ethereum: { createOnLogin: "users-without-wallets" } },
      }}
    >
      <WalletPanel labels={labels} />
    </PrivyProvider>
  );
}
