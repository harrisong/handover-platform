import { useAuth } from '../services/firebase';

export default function Login() {
  const { login, user } = useAuth();

  if (user) {
    return (
      <div className="container mx-auto p-8">
        <h1 className="text-2xl font-bold">Already signed in</h1>
        <p className="mt-2">Welcome, {user.name}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-lg">
        <h1 className="mb-4 text-2xl font-bold text-primary">Nurse Handover Platform</h1>
        <p className="mb-6 text-sm text-gray-600">
          Sign in with your Google account to access shift handover reports.
        </p>
        <button
          onClick={login}
          className="w-full rounded-md bg-primary py-2 px-4 text-white hover:bg-primary-hover"
        >
          Sign in with Google
        </button>
        <p className="mt-4 text-center text-xs text-gray-400">
          Powered by Firebase Authentication
        </p>
      </div>
    </div>
  );
}
