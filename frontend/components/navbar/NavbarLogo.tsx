"use client";

import Image from "next/image";
import Link from "next/link";

export function NavbarLogo() {
    return (
        <div className="shrink-0 flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3">
                <div className="relative h-12 w-auto flex items-center">
                    <Image 
                        src="/img_uniputumayo/logo.svg" 
                        alt="Logo UniPutumayo" 
                        width={120} 
                        height={40} 
                        className="h-10 w-auto object-contain"
                        style={{ height: '100%', width: 'auto' }} 
                        priority 
                    />
                </div>
                <div className="flex flex-col">
                    <span className="font-bold text-gray-900 leading-none uppercase">{"UNIPUTUMAYO"}</span>
                    <span className="text-[10px] tracking-widest text-primary-blue font-semibold uppercase">{"BOLSA DE EMPLEO"}</span>
                </div>
            </Link>
        </div>
    );
}
