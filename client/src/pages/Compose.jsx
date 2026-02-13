import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiUpload } from '../api';

const MAX_CHARS = 500;

export default function Compose() {
  const [content, setContent] = useState('');
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const navigate = useNavigate();

  const remaining = MAX_CHARS - content.length;

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5MB');
      return;
    }
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setError('');
  };

  const removeImage = () => {
    setImage(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() || loading) return;
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('content', content.trim());
      if (image) formData.append('image', image);

      await apiUpload('/api/posts', formData);
      navigate('/feed');
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container pt-20">
      <h1 className="text-2xl font-bold text-[#dfe6e9] mb-6">Create a post</h1>

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        {/* Text area */}
        <div className="relative">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value.slice(0, MAX_CHARS))}
            placeholder="What's on your mind?"
            className="input min-h-[160px] text-base"
            autoFocus
          />
          <span className={`absolute bottom-3 right-3 text-xs font-medium ${remaining < 50 ? remaining < 0 ? 'text-[#e74c3c]' : 'text-[#fd79a8]' : 'text-[#636e72]'}`}>
            {remaining}
          </span>
        </div>

        {/* Image preview */}
        {preview && (
          <div className="relative inline-block">
            <img src={preview} alt="Upload preview" className="max-h-64 rounded-xl object-cover" />
            <button
              type="button"
              onClick={removeImage}
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 flex items-center justify-center text-white hover:bg-black/80 transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        )}

        {/* Error */}
        {error && <p className="text-[#e74c3c] text-sm">{error}</p>}

        {/* Actions */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="btn btn-ghost text-sm"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            Add image
          </button>
          <input
            type="file"
            ref={fileRef}
            onChange={handleImageSelect}
            accept="image/*"
            className="hidden"
          />
          <button
            type="submit"
            disabled={!content.trim() || loading}
            className="btn btn-primary px-8"
          >
            {loading ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>
    </div>
  );
}
