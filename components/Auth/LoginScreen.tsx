import React from 'react';
import { useAuth } from '../../contexts/AuthContext';

export const LoginScreen: React.FC = () => {
  const { signInWithGoogle } = useAuth();
  const [error, setError] = React.useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      console.error("Login error:", err);
      let msg = "Error al iniciar sesión.";
      if (err.code === 'auth/popup-closed-by-user') msg = "Se cerró la ventana de inicio de sesión.";
      if (err.code === 'auth/cancelled-popup-request') msg = "Se canceló la solicitud.";
      if (err.code === 'auth/operation-not-allowed') msg = "El inicio de sesión con Google no está habilitado en Firebase.";
      if (err.code === 'auth/unauthorized-domain') msg = "Este dominio (localhost) no está autorizado en Firebase.";
      setError(msg + " (" + err.code + ")");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white relative overflow-hidden">
      <div className="absolute w-96 h-96 bg-fuchsia-500 rounded-full opacity-20 -top-20 -left-20 blur-3xl animate-blob"></div>
      <div className="absolute w-[30rem] h-[30rem] bg-sky-500 rounded-full opacity-20 bottom-0 -right-20 blur-3xl animate-blob animation-delay-2000"></div>

      <div className="glass-panel p-8 rounded-2xl shadow-2xl max-w-md w-full z-10 text-center border border-slate-700/50 bg-slate-800/50 backdrop-blur-xl">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-sky-400 to-fuchsia-400 bg-clip-text text-transparent">Studia</h1>
        <p className="text-slate-400 mb-8">Tu compañero de estudio inteligente.</p>

        <div className="space-y-4">
          <button
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 bg-white text-slate-900 font-semibold py-3 px-6 rounded-lg hover:bg-slate-100 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continuar con Google
          </button>
          {error && (
            <div className="text-red-400 text-sm bg-red-900/20 p-3 rounded border border-red-900/50">
              {error}
            </div>
          )}
        </div>

        <p className="mt-6 text-xs text-slate-500">
          Al continuar, aceptas nuestros Términos de Servicio y Política de Privacidad.
        </p>
      </div>
    </div>
  );
};
