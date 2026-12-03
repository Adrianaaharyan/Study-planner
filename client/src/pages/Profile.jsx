import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { errorMessage } from '../api/client.js';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({ name: user.name, dailyGoalMinutes: user.dailyGoalMinutes });
  const [pw, setPw] = useState({ password: '', confirm: '' });

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ name: profile.name, dailyGoalMinutes: Number(profile.dailyGoalMinutes) });
      toast('Profile saved');
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.password.length < 6) return toast('Password must be at least 6 characters', 'error');
    if (pw.password !== pw.confirm) return toast('Passwords do not match', 'error');
    try {
      await updateProfile({ password: pw.password });
      setPw({ password: '', confirm: '' });
      toast('Password updated');
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <div className="stack-lg narrow">
      <div className="page-head">
        <div>
          <h1>Profile</h1>
          <p className="muted">Member since {new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      <form className="card form" onSubmit={saveProfile}>
        <div className="card-head"><h3>Account &amp; goals</h3></div>
        <label className="field">
          <span>Name</span>
          <input required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
        </label>
        <label className="field">
          <span>Email</span>
          <input value={user.email} disabled />
        </label>
        <label className="field">
          <span>Daily study goal (minutes)</span>
          <input type="number" min="0" max="1440" step="15" value={profile.dailyGoalMinutes}
            onChange={(e) => setProfile({ ...profile, dailyGoalMinutes: e.target.value })} />
        </label>
        <div className="form-actions"><button className="btn btn-primary">Save</button></div>
      </form>

      <form className="card form" onSubmit={savePassword}>
        <div className="card-head"><h3>Change password</h3></div>
        <div className="grid-2">
          <label className="field">
            <span>New password</span>
            <input type="password" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} />
          </label>
          <label className="field">
            <span>Confirm</span>
            <input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </label>
        </div>
        <div className="form-actions"><button className="btn btn-primary">Update password</button></div>
      </form>
    </div>
  );
}
