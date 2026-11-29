import Link from "next/link";

export default function NotFound() {

    return (
        <section
            data-keep-white
            className="py-8 sm:py-10 bg-white min-h-[100dvh] w-full flex items-center justify-center font-serif"
            style={{ backgroundColor: "#ffffff" }}
        >
            <div className="container mx-auto px-4 sm:px-6">
                <div className="flex justify-center">
                    <div className="w-full max-w-2xl text-center">
                        <div
                            className="bg-center bg-no-repeat bg-contain h-[220px] sm:h-[280px] md:h-[350px] lg:h-[400px] flex items-start justify-center pt-2 sm:pt-4"
                            style={{
                                backgroundImage: "url(https://cdn.dribbble.com/users/285475/screenshots/2083086/dribbble_1.gif)",
                            }}
                        >
                            <h1 className="text-6xl sm:text-7xl md:text-8xl font-bold leading-none">404</h1>
                        </div>
                        <div className="-mt-6 sm:-mt-12">
                            <h3 className="text-2xl sm:text-3xl md:text-4xl font-semibold mb-2">
                                {"404"}
                            </h3>
                            <p className="text-gray-600 mb-6 text-sm sm:text-base px-4">
                                {"Pareces estar perdido"}
                            </p>
                            <Link
                                href="/"
                                className="inline-block px-6 py-3 bg-[#39ac31] text-white font-medium transition-transform hover:scale-105 active:scale-95 shadow-lg text-sm sm:text-base"
                            >
                                {"Ir a Inicio"}
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
