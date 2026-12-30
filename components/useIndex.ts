"use client";

import type { IndexFile } from "@/lib/index-file";
import { type Load, useFile } from "./useFile";

/** 물건 목록 */
export const useIndex = (): [Load<IndexFile>, () => void] => useFile<IndexFile>("/data/index.json");
