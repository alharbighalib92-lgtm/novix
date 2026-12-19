"use client";

import dynamic from "next/dynamic";

/* 3D is loaded on demand, so pages stay light until a scene scrolls into view. */

export const Workstation = dynamic(() => import("./workstation"), { ssr: false, loading: () => null });
export const Art = dynamic(() => import("./art"), { ssr: false, loading: () => null });
export const StoreIcons = dynamic(() => import("./store-icons"), { ssr: false, loading: () => null });
export const Devices = dynamic(() => import("./devices"), { ssr: false, loading: () => null });
export const JourneyFilm = dynamic(() => import("./journey-film"), { ssr: false, loading: () => null });
