import { createContext, useContext, type ReactNode } from "react";

interface SelectionContextValue {
  selectedId: string | null;
  select: (id: string) => void;
}

const SelectionContext = createContext<SelectionContextValue | null>(null);

interface SelectionProviderProps {
  selectedId: string | null;
  select: (id: string) => void;
  children: ReactNode;
}

export function SelectionProvider({
  selectedId,
  select,
  children,
}: SelectionProviderProps) {
  return (
    <SelectionContext.Provider value={{ selectedId, select }}>
      {children}
    </SelectionContext.Provider>
  );
}

export function useSelection(): SelectionContextValue {
  const context = useContext(SelectionContext);
  if (!context) {
    throw new Error("useSelection должен использоваться внутри <SelectionProvider>");
  }
  return context;
}
