import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Cookies from "js-cookie";

const authMocks = vi.hoisted(() => ({
    getCurrentUser: vi.fn(),
    apiLogout: vi.fn(),
}));

vi.mock("@/lib/auth", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/lib/auth")>();
    return {
        ...actual,
        getCurrentUser: authMocks.getCurrentUser,
        logout: authMocks.apiLogout,
    };
});

import { AuthProvider, useAuth } from "@/context/AuthContext";

function AuthState() {
    const { isAuthenticated, isLoading, logout } = useAuth();
    return (
        <>
            <span>{isLoading ? "loading" : isAuthenticated ? "authenticated" : "anonymous"}</span>
            <button type="button" onClick={logout}>Cerrar sesión</button>
        </>
    );
}

describe("AuthProvider", () => {
    beforeEach(() => {
        Cookies.remove("access_token", { path: "/" });
        Cookies.remove("refresh_token", { path: "/" });
        Cookies.remove("user", { path: "/" });
        authMocks.getCurrentUser.mockReset();
        authMocks.apiLogout.mockReset();
    });

    it("does not request auth/me when there is no stored session", () => {
        render(
            <AuthProvider>
                <AuthState />
            </AuthProvider>,
        );

        expect(screen.getByText("anonymous")).toBeInTheDocument();
        expect(authMocks.getCurrentUser).not.toHaveBeenCalled();
    });

    it("clears the authenticated state immediately while the server revokes the session", async () => {
        Cookies.set("access_token", "access-token", { path: "/" });
        authMocks.getCurrentUser.mockResolvedValue({
            id: "user-1",
            email: "user@example.com",
            rol: "admin",
        });
        authMocks.apiLogout.mockReturnValue(new Promise(() => {}));

        render(
            <AuthProvider>
                <AuthState />
            </AuthProvider>,
        );

        await screen.findByText("authenticated");
        fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

        await waitFor(() => expect(screen.getByText("anonymous")).toBeInTheDocument());
        expect(authMocks.apiLogout).toHaveBeenCalledOnce();
    });
});
