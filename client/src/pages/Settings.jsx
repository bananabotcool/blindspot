import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';

export default function Settings() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar_url || '');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setProfileMsg({ type: 'error', text: 'Avatar must be under 5MB.' });
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    if (bio.length > 160) {
      setProfileMsg({ type: 'error', text: 'Bio must be 160 characters or less.' });
      return;
    }
    setProfileLoading(true);
    try {
      const formData = new FormData();
      formData.append('display_name', displayName.trim());
      formData.append('bio', bio.trim());
      if (avatarFile) formData.append('avatar', avatarFile);

      const res = await fetch('/api/users/me', {
        method: 'PUT',
        credentials: 'include',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      await refreshUser();
      setAvatarFile(null);
      setProfileMsg({ type: 'success', text: 'Profile updated.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message });
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'All fields are required.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'Passwords do not match.' });
      return;
    }
    setPasswordLoading(true);
    try {
      const res = await fetch('/api/users/me/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Password change failed');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg({ type: 'success', text: 'Password changed.' });
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err.message });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    try {
      const res = await fetch('/api/users/me', {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Delete failed');
      }
      await logout();
      navigate('/', { replace: true });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message });
      setShowDeleteConfirm(false);
    } finally {
      setDeleteLoading(false);
    }
  };

  const inputClass = 'w-full bg-bg border border-white/10 rounded-lg px-4 py-3 text-text placeholder-muted/50 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors';

  const Msg = ({ msg }) => {
    if (!msg.text) return null;
    const isErr = msg.type === 'error';
    return (
      <div className={`rounded-lg px-4 py-3 text-sm ${isErr ? 'bg-pink/10 border border-pink/30 text-pink' : 'bg-teal/10 border border-teal/30 text-teal'}`}>
        {msg.text}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-bg px-6 py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Settings</h1>

        {/* Profile Section */}
        <form onSubmit={handleProfileSave} className="bg-card rounded-2xl p-8 border border-white/5 space-y-6 mb-8">
          <h2 className="text-xl font-bold">Profile</h2>
          <Msg msg={profileMsg} />

          {/* Avatar */}
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-full bg-accent/20 border-2 border-accent/30 overflow-hidden flex-shrink-0 flex items-center justify-center">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <svg className="w-8 h-8 text-accent/50" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                </svg>
              )}
            </div>
            <div>
              <label className="px-4 py-2 bg-accent/10 text-accent rounded-lg text-sm font-medium cursor-pointer hover:bg-accent/20 transition-colors inline-block">
                Change avatar
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
              </label>
              <p className="text-muted text-xs mt-1">Max 5MB. JPG, PNG, or GIF.</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text/70 mb-2">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputClass}
              placeholder="Your display name"
              maxLength={50}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text/70 mb-2">Bio</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className={`${inputClass} resize-none`}
              placeholder="Tell people about yourself"
              rows={3}
              maxLength={160}
            />
            <p className="text-muted text-xs mt-1 text-right">{bio.length}/160</p>
          </div>

          <button
            type="submit"
            disabled={profileLoading}
            className="bg-accent text-white font-bold px-6 py-3 rounded-lg hover:bg-accent/80 transition-colors disabled:opacity-50"
          >
            {profileLoading ? 'Saving...' : 'Save changes'}
          </button>
        </form>

        {/* Change Password */}
        <form onSubmit={handlePasswordChange} className="bg-card rounded-2xl p-8 border border-white/5 space-y-6 mb-8">
          <h2 className="text-xl font-bold">Change Password</h2>
          <Msg msg={passwordMsg} />

          <div>
            <label className="block text-sm font-medium text-text/70 mb-2">Current Password</label>
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputClass} autoComplete="current-password" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text/70 mb-2">New Password</label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputClass} placeholder="At least 6 characters" autoComplete="new-password" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text/70 mb-2">Confirm New Password</label>
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputClass} autoComplete="new-password" />
          </div>

          <button
            type="submit"
            disabled={passwordLoading}
            className="bg-accent text-white font-bold px-6 py-3 rounded-lg hover:bg-accent/80 transition-colors disabled:opacity-50"
          >
            {passwordLoading ? 'Changing...' : 'Change password'}
          </button>
        </form>

        {/* Danger Zone */}
        <div className="bg-card rounded-2xl p-8 border border-pink/20 space-y-4">
          <h2 className="text-xl font-bold text-pink">Danger Zone</h2>
          <p className="text-muted text-sm">Permanently delete your account and all data. This cannot be undone.</p>
          {!showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="bg-pink/10 text-pink font-bold px-6 py-3 rounded-lg border border-pink/30 hover:bg-pink/20 transition-colors"
            >
              Delete account
            </button>
          ) : (
            <div className="flex items-center gap-4">
              <button
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
                className="bg-pink text-white font-bold px-6 py-3 rounded-lg hover:bg-pink/80 transition-colors disabled:opacity-50"
              >
                {deleteLoading ? 'Deleting...' : 'Yes, delete everything'}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="text-muted hover:text-text transition-colors font-medium"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
