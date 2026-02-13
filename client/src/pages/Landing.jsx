import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';

export default function Landing() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [guestLoading, setGuestLoading] = useState(null);

  const loginAsGuest = async (num) => {
    setGuestLoading(num);
    try {
      await login(`guest${num}@blindspot.app`, `guest${num}`);
      navigate('/feed', { replace: true });
    } catch {
      // silently fail — guest accounts may not exist yet
      setGuestLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-bg">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <span className="text-2xl font-bold text-accent tracking-tight">blind<span className="text-text">spot</span></span>
        <div className="flex gap-4">
          {user ? (
            <Link to="/feed" className="px-5 py-2 bg-accent text-white rounded-lg font-medium hover:bg-accent/80 transition-colors">
              Go to Feed
            </Link>
          ) : (
            <>
              <Link to="/login" className="px-5 py-2 text-text/70 hover:text-text transition-colors font-medium">
                Log in
              </Link>
              <Link to="/register" className="px-5 py-2 bg-accent text-white rounded-lg font-medium hover:bg-accent/80 transition-colors">
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="flex flex-col items-center justify-center text-center px-6 pt-24 pb-32">
        {/* Blind spot icon */}
        <div className="w-20 h-20 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center mb-8">
          <svg className="w-10 h-10 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
          </svg>
        </div>

        <h1 className="text-5xl sm:text-7xl font-extrabold leading-tight mb-6 max-w-3xl">
          Post without<br />
          <span className="text-accent">the pressure.</span>
        </h1>
        <p className="text-lg sm:text-xl text-muted max-w-xl mb-12 leading-relaxed">
          A social network where everyone sees your posts — but you never see your own stats. No vanity metrics. No dopamine traps. Just expression.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <Link to="/register" className="px-8 py-4 bg-accent text-white font-bold rounded-xl text-lg hover:bg-accent/80 hover:scale-105 transition-all duration-300">
            Create your account
          </Link>
          <a href="#how-it-works" className="px-8 py-4 border border-text/20 text-text/70 font-medium rounded-xl text-lg hover:border-accent/50 hover:text-text transition-all duration-300">
            How it works
          </a>
        </div>

        {/* Guest demo */}
        <div className="flex flex-col items-center gap-3">
          <button
            onClick={() => loginAsGuest(1)}
            disabled={guestLoading !== null}
            className="px-8 py-4 bg-accent text-white font-bold rounded-xl text-lg hover:bg-accent/80 hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {guestLoading === 1 ? 'Logging in...' : 'Try as Guest'}
          </button>
          <button
            onClick={() => loginAsGuest(2)}
            disabled={guestLoading !== null}
            className="px-6 py-3 border border-accent/30 text-accent/80 font-medium rounded-xl text-sm hover:border-accent hover:text-accent transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {guestLoading === 2 ? 'Logging in...' : 'Open another tab as Guest 2 to see the difference'}
          </button>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="px-6 pb-32">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-bold text-center mb-16">
            How <span className="text-accent">Blind Spot</span> works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Post freely',
                desc: 'Share your thoughts, photos, and ideas without worrying about numbers. Your content exists purely for expression.',
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                  </svg>
                ),
              },
              {
                step: '02',
                title: 'Others see your stats',
                desc: 'Your followers, likes, and engagement are visible to everyone else. The world sees your impact — just not you.',
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                  </svg>
                ),
              },
              {
                step: '03',
                title: "You don't",
                desc: 'Your own metrics are hidden. Once a month, you get a 60-second Mirror Moment to glimpse your true reach.',
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                  </svg>
                ),
              },
            ].map((item) => (
              <div key={item.step} className="bg-card rounded-2xl p-8 border border-white/5 hover:border-accent/30 transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-accent/10 text-accent flex items-center justify-center mb-5 group-hover:bg-accent/20 transition-colors">
                  {item.icon}
                </div>
                <span className="text-accent/50 text-sm font-mono font-bold">{item.step}</span>
                <h3 className="text-xl font-bold mt-1 mb-3">{item.title}</h3>
                <p className="text-muted leading-relaxed text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mirror Moment teaser */}
      <section className="px-6 pb-32">
        <div className="max-w-3xl mx-auto text-center bg-card rounded-2xl p-12 border border-accent/20 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent" />
          <div className="relative">
            <h2 className="text-3xl font-bold mb-4">The Mirror Moment</h2>
            <p className="text-muted leading-relaxed mb-8">
              Once a month, for exactly 60 seconds, the veil lifts. You see everything — your followers, your likes, your reach. Then it's gone. What you do with that knowledge is up to you.
            </p>
            <Link to="/register" className="inline-block px-8 py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent/80 transition-colors">
              Join the experiment
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-muted text-sm">Blind Spot &mdash; Post without the pressure.</span>
          <span className="text-muted/50 text-sm">&copy; 2026</span>
        </div>
      </footer>
    </div>
  );
}
