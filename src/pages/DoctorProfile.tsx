import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Separator } from '@/components/ui/separator';
import { UserAvatar } from '@/components/UserAvatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { changePassword, updateContact } from '@/lib/db';
import { useState } from 'react';
import { toast } from 'sonner';
import { Lock, Mail } from 'lucide-react';
import { motion } from 'framer-motion';
import { DoctorAvailabilityEditor } from '@/components/DoctorAvailability';

const DoctorProfile = () => {
  const { currentUser, updateUser } = useAuth();
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  if (!currentUser) return null;

  const [email, setEmail] = useState(currentUser.email);
  const [phone, setPhone] = useState(currentUser.phone);
  const [updatingContact, setUpdatingContact] = useState(false);

  const fields = [
    { label: 'Full Name', value: currentUser.name },
    { label: 'Medical License', value: currentUser.licenseNumber || '—', mono: true },
    { label: 'Hospital / Clinic', value: currentUser.hospitalName || '—' },
  ];

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (newPwd !== confirmPwd) {
      toast.error('New passwords do not match.');
      return;
    }
    setChangingPwd(true);
    try {
      await changePassword(currentUser.id, currentPwd, newPwd);
      toast.success('Password changed successfully!');
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setChangingPwd(false);
    }
  };

  const handleContactUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingContact(true);
    try {
      const updatedUser = await updateContact(currentUser.id, email, phone);
      // Since currentUser comes from useAuth context, we should update it there too if we can
      // But we just added updateUser to the context!
      // I'll need to destructure updateUser from useAuth() first.
      toast.success('Contact info updated successfully!');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUpdatingContact(false);
    }
  };

  return (
    <DashboardLayout user={currentUser}>
      <div className="max-w-lg space-y-8">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight mb-1">Profile</h1>
          <p className="text-sm text-muted-foreground">Your professional information</p>
        </div>

        {/* Profile card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="clinical-card-static"
        >
          <div className="flex items-center gap-4 mb-6">
            <UserAvatar name={currentUser.name} role="doctor" size="lg" />
            <div>
              <p className="font-semibold text-foreground">{currentUser.name}</p>
              <p className="text-sm text-muted-foreground">{currentUser.hospitalName}</p>
            </div>
          </div>
          <div className="space-y-4">
            {fields.map((field, i) => (
              <div key={field.label}>
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
                  {field.label}
                </span>
                <p className={`text-foreground font-medium mt-0.5 ${field.mono ? 'tabular-nums' : ''}`}>
                  {field.value}
                </p>
                {i < fields.length - 1 && <Separator className="mt-4" />}
              </div>
            ))}
          </div>
        </motion.div>

        {/* Availability */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
          <DoctorAvailabilityEditor doctorId={currentUser.id} />
        </motion.div>

        {/* Update Contact Info */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.09 }}
          className="clinical-card-static"
        >
          <div className="flex items-center gap-2 mb-4">
            <Mail className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground">Contact Information</h2>
          </div>
          <form onSubmit={async (e) => {
            e.preventDefault();
            setUpdatingContact(true);
            try {
              const updatedUser = await updateContact(currentUser.id, email, phone);
              updateUser(updatedUser);
              toast.success('Contact info updated successfully!');
            } catch (err: any) {
              toast.error(err.message);
            } finally {
              setUpdatingContact(false);
            }
          }} className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Email Address</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Phone Number</Label>
              <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </div>
            <Button type="submit" size="sm" disabled={updatingContact} className="mt-2">
              {updatingContact ? 'Updating...' : 'Update Contact Info'}
            </Button>
          </form>
        </motion.div>

        {/* Change password */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="clinical-card-static"
        >
          <div className="flex items-center gap-2 mb-4">
            <Lock className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground">Change Password</h2>
          </div>
          <form onSubmit={handlePasswordChange} className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Current Password</Label>
              <Input type="password" value={currentPwd} onChange={(e) => setCurrentPwd(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">New Password</Label>
              <Input type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} placeholder="Minimum 8 characters" minLength={8} required />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Confirm New Password</Label>
              <Input type="password" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} required />
            </div>
            <Button type="submit" size="sm" disabled={changingPwd} className="mt-2">
              {changingPwd ? 'Changing...' : 'Update Password'}
            </Button>
          </form>
        </motion.div>
      </div>
    </DashboardLayout>
  );
};

export default DoctorProfile;
