import { createContext, useContext } from "react";

export const ToastContext = createContext(null);

/** `const { show } = useToast(); show("Réservation enregistrée", "success");` */
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast doit être utilisé dans un ToastProvider.");
  }
  return context;
}
