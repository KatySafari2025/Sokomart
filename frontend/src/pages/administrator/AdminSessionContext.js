import { createContext } from "react";

// The verified administrator profile, provided once by AdminRoute and
// consumed by AdminShell so identity cannot drift between pages or tabs.
export const AdminSessionContext = createContext({ profile: null });
