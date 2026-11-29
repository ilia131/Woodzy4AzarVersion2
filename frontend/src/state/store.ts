import { configureStore } from "@reduxjs/toolkit";
import { authReducer } from "@/features/auth/state";
import { guestCartReducer } from "@/features/cart/state";
import type { QueryClient } from "@tanstack/react-query";

export const makeStore = (queryClient: QueryClient) => configureStore({
  reducer: { auth: authReducer, guestCart: guestCartReducer },
  middleware: getDefault => getDefault({ thunk: { extraArgument: queryClient } }),
});
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
