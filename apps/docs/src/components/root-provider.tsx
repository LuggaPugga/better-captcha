"use client";
import { type Framework, FrameworkProvider } from "fumadocs-core/framework";
import { RootProvider as BaseRootProvider } from "fumadocs-ui/provider/base";
import Image from "next/image";
import Link from "next/link";
import { useParams, usePathname as useNextPathname, useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/** English pages are prerendered under `/en`, but served without it. Hydration fails unless both use the same path. */
function usePathname() {
	return useNextPathname().replace(/^\/en(?=\/|$)/, "") || "/";
}

export function RootProvider(props: ComponentProps<typeof BaseRootProvider>) {
	return (
		<FrameworkProvider
			usePathname={usePathname}
			useRouter={useRouter}
			useParams={useParams}
			Link={Link as Framework["Link"]}
			Image={Image as Framework["Image"]}
		>
			<BaseRootProvider {...props} />
		</FrameworkProvider>
	);
}
