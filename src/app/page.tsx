"use client";

import { Suspense } from "react";
import { ServicesProvider } from "@/hooks/services-context";
import Header from "./components/Header";
import Main from "./components/Main";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <div className="hero">
          <div className="wrap">
            <h1>Build your <span>Monero</span> stack</h1>
            <p>Configure your node, add services, and deploy with an install script or Docker Compose.</p>
          </div>
        </div>
        <Suspense fallback={<div className="wrap loading" role="status">Loading your stack…</div>}>
          <ServicesProvider>
            <Main />
          </ServicesProvider>
        </Suspense>
      </main>
    </>
  );
}
