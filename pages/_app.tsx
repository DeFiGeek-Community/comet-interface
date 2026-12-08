import "../styles/globals.css";
import "@rainbow-me/rainbowkit/styles.css";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/router";
import {
  getDefaultWallets,
  RainbowKitProvider,
  darkTheme,
} from "@rainbow-me/rainbowkit";
import { configureChains, createConfig, WagmiConfig } from "wagmi";
import "../i18n/configs";
import { mainnet, sepolia } from "wagmi/chains";
import { alchemyProvider } from "wagmi/providers/alchemy";
import { infuraProvider } from "wagmi/providers/infura";
import { jsonRpcProvider } from "wagmi/providers/jsonRpc";
import type { AppProps } from "next/app";
import { ChakraProvider, theme } from "@chakra-ui/react";
import { CacheProvider } from "@chakra-ui/next-js";
import { Center } from "utils/chakraUtils";
import { HashLoader } from "react-spinners";
import { CustomAvatar } from "components/shared/AvatarComponent";
import { AppDataProvider } from "components/Provider/AppDataProvider";
import { PoolProvider } from "components/Provider/PoolProvider";
import { ReloadContextProvider } from "components/Provider/ReloadContextProvider";

const customTheme = {
  ...theme,
  fonts: {
    ...theme.fonts,
    body: `'Avenir Next', ${theme.fonts.body}`,
    heading: `'Avenir Next', ${theme.fonts.heading}`,
  },
};

// Keyless public RPCs used when Alchemy/Infura fail (e.g. quota exhausted).
// wagmi's default publicProvider (cloudflare-eth.com) no longer serves requests.
const FALLBACK_RPC_URLS: Record<number, string[]> = {
  [mainnet.id]: ["https://ethereum-rpc.publicnode.com", "https://eth.drpc.org"],
  [sepolia.id]: [
    "https://ethereum-sepolia-rpc.publicnode.com",
    "https://1rpc.io/sepolia",
  ],
};

const fallbackRpc = (index: number) => ({
  rpc: (chain: { id: number }) => {
    const http = FALLBACK_RPC_URLS[chain.id]?.[index];
    return http ? { http } : null;
  },
});

const { chains, publicClient } = configureChains(
  [mainnet, sepolia],
  [
    alchemyProvider({ apiKey: process.env.NEXT_PUBLIC_ALCHEMY_ID ?? "" }),
    infuraProvider({ apiKey: process.env.NEXT_PUBLIC_INFURA_ID ?? "" }),
    jsonRpcProvider(fallbackRpc(0)),
    jsonRpcProvider(fallbackRpc(1)),
  ],
);

const { connectors } = getDefaultWallets({
  appName: "comet",
  projectId: process.env.NEXT_PUBLIC_PROJECT_ID ?? "",
  chains,
});

const wagmiConfig = createConfig({
  autoConnect: true,
  connectors,
  publicClient,
});

function MyApp({ Component, pageProps }: AppProps) {
  const [isRendered, setIsRendered] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setIsRendered(true);
  }, []);

  return (
    <CacheProvider>
      <ChakraProvider theme={customTheme}>
        <WagmiConfig config={wagmiConfig}>
          <RainbowKitProvider
            chains={chains}
            theme={darkTheme()}
            modalSize="compact"
            avatar={CustomAvatar}
          >
            {isRendered && router.isReady ? (
              <AppDataProvider>
                <PoolProvider>
                  <ReloadContextProvider>
                    <Component {...pageProps} />
                  </ReloadContextProvider>
                </PoolProvider>
              </AppDataProvider>
            ) : (
              <Center height="100vh">
                <HashLoader color="#FFF" />
              </Center>
            )}
          </RainbowKitProvider>
        </WagmiConfig>
      </ChakraProvider>
    </CacheProvider>
  );
}

export default MyApp;
