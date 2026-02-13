import { Link } from 'react-router-dom';
import { useAuth } from '../App';

export default function NotFound() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center mx-auto mb-8">
          <svg className="w-10 h-10 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
          </svg>
        </div>
        <h1 className="text-6xl font-extrabold text-accent mb-4">404</h1>
        <p className="text-2xl font-bold mb-2">Lost in the Blind Spot</p>
        <p className="text-muted mb-8">This page doesn't exist — or maybe you just can't see it.</p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to={user ? '/feed' : '/'} className="px-6 py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent/80 transition-colors">
            {user ? 'Back to Feed' : 'Go Home'}
          </Link>
          {user && (
            <Link to="/" className="px-6 py-3 border border-white/20 text-text/70 font-medium rounded-xl hover:border-accent/50 hover:text-text transition-colors">
              Landing Page
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
