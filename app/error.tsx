"use client";

import { Broken } from "@/components/Broken";

const PageBroken = ({ retry }: { error: unknown; retry: () => void }) => <Broken onAgain={retry} />;
export default PageBroken;
