export const isLoginSurface=()=>typeof window!=='undefined'&&(window.location.pathname==='/'||/login|signin|signup|sign-up|forgotpassword|forgot-password/i.test(window.location.pathname));
