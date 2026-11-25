import { createSlice, type PayloadAction, type ThunkAction, type UnknownAction } from "@reduxjs/toolkit";
import { authApi } from "./api";
import { baseApi } from "@/infrastructure/api/base-api";
import { holdCredentials, takeCredentials } from "@/infrastructure/api/credentials";
import type { User } from "@/app/session-actions";
import type { RootState } from "@/state/store";

type Thunk<T> = ThunkAction<Promise<T>, RootState, unknown, UnknownAction>;
type AuthState = { user: User | null; isAuthenticated: boolean; isLoading: boolean; isInitialized: boolean; error: string | null };
const initialState: AuthState = { user: null, isAuthenticated: false, isLoading: false, isInitialized: false, error: null };
const auth = createSlice({
  name: "auth", initialState,
  reducers: {
    loading(state) { state.isLoading = true; state.error = null; },
    finish(state, { payload }: PayloadAction<{ user: User | null; error?: string }>) {
      state.user = payload.user;
      state.isAuthenticated = payload.user !== null;
      state.isInitialized = true;
      state.isLoading = false;
      state.error = payload.error ?? null;
    },
  },
});

export const authReducer = auth.reducer;

export const selectIsAuthenticated = (state: RootState) => state.auth.isAuthenticated;
export const selectCurrentUser = (state: RootState) => state.auth.user;
export const selectAuthLoading = (state: RootState) => state.auth.isLoading;
export const selectAuthInitialized = (state: RootState) => state.auth.isInitialized;

async function withSessionLock<T>(request: () => Promise<T>): Promise<T> {
  return typeof navigator !== "undefined" && navigator.locks
    ? await navigator.locks.request("woodzy-session", request)
    : request();
}

export const refreshSession = (initialOnly = false): Thunk<boolean> => async (dispatch, getState) => {
  const state = getState().auth;
  if (state.isLoading || (initialOnly && state.isInitialized)) return false;
  dispatch(auth.actions.loading());
  try {
    const result = await withSessionLock(() => dispatch(authApi.endpoints.verifySession.initiate(undefined, { track: false })).unwrap());
    if (state.user?.id !== result.user?.id && state.user) dispatch(baseApi.util.resetApiState());
    dispatch(auth.actions.finish({ user: result.user }));
    if (result.rotated) dispatch(baseApi.util.invalidateTags(["Dashboard"]));
    return result.rotated;
  } catch {
    if (state.user) dispatch(baseApi.util.resetApiState());
    dispatch(auth.actions.finish({ user: null, error: "بررسی نشست موقتاً در دسترس نیست." }));
    return false;
  }
};
export const initializeAuth = () => refreshSession(true);
export const fetchCurrentUser = () => refreshSession();

export const loginUser = (phone: string, password: string): Thunk<boolean> => async (dispatch, getState) => {
  if (getState().auth.isLoading) return false;
  dispatch(auth.actions.loading());
  const key = holdCredentials({ phone, password });
  try {
    const result = await withSessionLock(() => dispatch(authApi.endpoints.login.initiate(key, { track: false })).unwrap());
    if (result.user) dispatch(baseApi.util.resetApiState());
    dispatch(auth.actions.finish({ user: result.user ?? null, error: result.error }));
    return !!result.user;
  } catch {
    dispatch(auth.actions.finish({ user: null, error: "ورود موقتاً در دسترس نیست." }));
    return false;
  } finally { takeCredentials(key); }
};

export const registerUser = (form: FormData): Thunk<boolean> => async (dispatch, getState) => {
  if (getState().auth.isLoading) return false;
  dispatch(auth.actions.loading());
  const key = holdCredentials(form);
  try {
    const result = await dispatch(authApi.endpoints.register.initiate(key, { track: false })).unwrap();
    dispatch(auth.actions.finish({ user: null, error: result.error }));
    return !!result.registered;
  } catch {
    dispatch(auth.actions.finish({ user: null, error: "ثبت‌نام موقتاً در دسترس نیست." }));
    return false;
  } finally { takeCredentials(key); }
};

export const logoutUser = (): Thunk<boolean> => async (dispatch, getState) => {
  if (getState().auth.isLoading) return false;
  dispatch(auth.actions.loading());
  let revoked = false;
  try { revoked = await withSessionLock(() => dispatch(authApi.endpoints.logout.initiate(undefined, { track: false })).unwrap()); }
  catch {
    dispatch(auth.actions.finish({ user: getState().auth.user, error: "خروج در دسترس نیست. دوباره تلاش کنید." }));
    return false;
  }
  dispatch(baseApi.util.resetApiState());
  dispatch(auth.actions.finish({ user: null, error: revoked ? undefined : "نشست محلی پایان یافت؛ لغو نشست در سرور تأیید نشد." }));
  return true;
};
