import {
  AlertTriangle,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Copy,
  Download,
  FileCheck2,
  FileText,
  Gamepad2,
  Gift,
  HardDrive,
  History,
  Info,
  LayoutGrid,
  Library,
  Mail,
  MessageSquareHeart,
  Pause,
  PhoneCall,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Ticket,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import {
  ActiveRoute,
  AppProgressState,
  ExamTarget,
  FeedbackEntry,
  GiftCardItem,
  MentorTrack,
  UserProfile,
} from '../types';
import {
  useNetworkState,
  useOfflineReadiness,
  usePWAInstall,
} from '../utils/network';
import { compressProfilePhotoFile } from '../utils/storage';
import { formatBytesCompact } from '../utils/cloudMediaCache';
import { useCloudMedia } from './CloudMediaVault';
import { PWAInstallButton } from './PWAInstallButton';

const PROMO_GIFT_CODES: Record<string, { coins: number; label: string }> = {
  BHARTEA100: { coins: 100, label: 'Welcome Starter Gift' },
  GURUKUL250: { coins: 250, label: 'Gurukul Study Bonus' },
  SANKALP500: { coins: 500, label: 'Ranker Focus Reward' },
};

/* -------------------------------------------------------------------------- */
/* 1. Buy or Manage Gift Cards                                                */
/* -------------------------------------------------------------------------- */

export const GiftCardsView: React.FC<{
  progress: AppProgressState;
  onBuyGiftCard: (amountCoins: number, note?: string) => GiftCardItem | null;
  onRedeemCode: (code: string) => { ok: boolean; message: string };
}> = ({ progress, onBuyGiftCard, onRedeemCode }) => {
  const [selectedAmount, setSelectedAmount] = useState<number>(250);
  const [note, setNote] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const amounts = [100, 250, 500, 1000];

  const handleBuy = () => {
    if (progress.coins < selectedAmount) {
      setStatusMsg({
        ok: false,
        text: `You need ${selectedAmount} Coins (available: ${progress.coins} Coins).`,
      });
      return;
    }
    const created = onBuyGiftCard(selectedAmount, note.trim() || undefined);
    if (created) {
      setNote('');
      setStatusMsg({
        ok: true,
        text: `Gift card ${created.code} created for ${created.amountCoins} Coins.`,
      });
    }
  };

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-4xl mx-auto">
      <section className="rounded-3xl bg-gradient-to-r from-[#2B1408] via-[#1B0D06] to-[#0D1326] border border-amber-500/35 p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Buy or Manage Gift Cards
            </h2>
            <p className="text-sm text-amber-100/80">
              Convert study coins into shareable Gurukul Bhartea gift codes
            </p>
          </div>
        </div>
        <span className="text-sm font-bold text-amber-300 font-mono-tabular">
          Balance: {progress.coins} Coins
        </span>
      </section>

      <section className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4">
        <h3 className="text-base font-bold text-white">Create a New Gift Card</h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {amounts.map((amt) => {
            const active = selectedAmount === amt;
            return (
              <button
                key={amt}
                type="button"
                onClick={() => setSelectedAmount(amt)}
                className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-sm font-bold font-mono-tabular transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-[#060912] text-slate-200 border-white/10 hover:border-amber-400/40'
                }`}
              >
                {amt} Coins
              </button>
            );
          })}
        </div>

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note (e.g. For Physics Study Buddy)..."
          aria-label="Gift Card Note"
          className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#060912] border border-white/10 focus:border-amber-400/60 focus:outline-none text-sm text-white placeholder:text-slate-500"
        />

        {statusMsg && (
          <p
            className={`text-sm font-medium ${
              statusMsg.ok ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {statusMsg.text}
          </p>
        )}

        <button
          type="button"
          onClick={handleBuy}
          className="min-h-[46px] px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Gift className="w-4 h-4" />
          <span>Buy {selectedAmount} Coins Gift Card</span>
        </button>
      </section>

      <section className="space-y-3">
        <h3 className="text-base font-bold text-white px-1">
          Your Gift Cards ({progress.giftCards.length})
        </h3>

        {progress.giftCards.length === 0 ? (
          <div className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-7 text-center text-sm text-slate-400">
            No gift cards created yet. Create one above to share or store coins.
          </div>
        ) : (
          <div className="space-y-3">
            {progress.giftCards.map((card) => (
              <div
                key={card.id}
                className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono-tabular font-bold text-amber-300">
                      {card.amountCoins} Coins
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        card.status === 'active'
                          ? 'text-emerald-300 font-semibold'
                          : 'text-slate-400'
                      }
                    >
                      {card.status === 'active' ? 'Active' : 'Redeemed'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(card.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="text-base font-mono-tabular font-bold text-white tracking-wider">
                    {card.code}
                  </div>
                  {card.note && (
                    <p className="text-xs text-slate-400">{card.note}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(card.id, card.code)}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === card.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>

                  {card.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = onRedeemCode(card.code);
                        setStatusMsg({ ok: res.ok, text: res.message });
                      }}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs font-bold text-emerald-200 cursor-pointer"
                    >
                      Redeem
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Redeem a Gift Card                                                      */
/* -------------------------------------------------------------------------- */

export const RedeemGiftCardView: React.FC<{
  progress: AppProgressState;
  onRedeemCode: (code: string) => { ok: boolean; message: string };
}> = ({ progress, onRedeemCode }) => {
  const [code, setCode] = useState('');
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const res = onRedeemCode(code.trim().toUpperCase());
    setResult(res);
    if (res.ok) setCode('');
  };

  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-3xl mx-auto">
      <section className="rounded-3xl bg-gradient-to-r from-[#2D0E1B] via-[#1C0811] to-[#0D1326] border border-rose-500/35 p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Redeem a Gift Card</h2>
            <p className="text-sm text-rose-100/80">
              Enter your Bhartea gift code or study voucher to add coins
            </p>
          </div>
        </div>
        <span className="text-sm font-bold text-amber-300 font-mono-tabular">
          Balance: {progress.coins} Coins
        </span>
      </section>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4"
      >
        <label className="block text-sm font-semibold text-slate-200">
          Gift Card Code
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. BHARTEA100 or BHRT-XXXX-XXXX"
            className="mt-2 w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#060912] border border-white/15 focus:border-amber-400/70 focus:outline-none text-base font-mono-tabular tracking-wider text-white placeholder:text-slate-500"
          />
        </label>

        {result && (
          <div
            className={`rounded-xl px-4 py-3 text-sm font-medium border ${
              result.ok
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
            }`}
          >
            {result.message}
          </div>
        )}

        <button
          type="submit"
          className="min-h-[46px] px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Ticket className="w-4 h-4" />
          <span>Redeem Code</span>
        </button>
      </form>

      <section className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-3">
        <h3 className="text-sm font-bold text-white">Starter Study Vouchers</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {Object.entries(PROMO_GIFT_CODES).map(([promo, info]) => {
            const used = progress.redeemedPromoCodes.includes(promo);
            return (
              <button
                key={promo}
                type="button"
                disabled={used}
                onClick={() => setCode(promo)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  used
                    ? 'bg-white/[0.02] border-white/5 text-slate-500 cursor-not-allowed'
                    : 'bg-[#060912] border-amber-400/30 hover:border-amber-400/60 text-white cursor-pointer'
                }`}
              >
                <div className="text-xs font-mono-tabular font-bold text-amber-300">
                  {promo}
                </div>
                <div className="text-xs text-slate-300 mt-1">
                  +{info.coins} Coins · {used ? 'Claimed' : 'Tap to fill'}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Settings                                                                */
/* -------------------------------------------------------------------------- */

export const SettingsView: React.FC<{
  progress: AppProgressState;
  lastOpenedRouteLabel?: string | null;
  onResumeLastRoute?: () => void;
  onUpdateProfile: (profile: UserProfile) => void;
  onChangeExamTarget: (target: ExamTarget) => void;
  onSelectMentorTrack: (track: MentorTrack) => void;
  onToggleSoundEffects: (enabled: boolean) => void;
  onToggleLowDataMode: (enabled: boolean) => void;
  onResetAllProgress: () => void;
}> = ({
  progress,
  lastOpenedRouteLabel,
  onResumeLastRoute,
  onUpdateProfile,
  onChangeExamTarget,
  onSelectMentorTrack,
  onToggleSoundEffects,
  onToggleLowDataMode,
  onResetAllProgress,
}) => {
  const [name, setName] = useState(progress.userProfile.name);
  const [tagline, setTagline] = useState(progress.userProfile.tagline || '');
  const [savedNotice, setSavedNotice] = useState(false);
  const [googleHintVisible, setGoogleHintVisible] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClearMedia, setConfirmClearMedia] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const { isOnline, isWeakConnection, effectiveType } = useNetworkState();
  const { isInstallable, isInstalled, isIOS } = usePWAInstall();
  const {
    isNativeBundled,
    bundledAssetsAvailable,
    isOfflineReady,
    allScreensWarmed,
    isPreparing,
    prepareAllScreensOffline,
  } = useOfflineReadiness();
  const {
    config: cloudConfig,
    stats: cloudStats,
    storageInfo,
    downloadPrefs,
    downloadTasks,
    lastIntegrityReport,
    updateConfig: updateCloudConfig,
    updateDownloadPrefs,
    openFolder: openCloudFolder,
    confirmLargeDownload,
    pauseDownload,
    resumeDownload,
    retryDownload,
    cancelDownload,
    pauseAllDownloads,
    resumeAllDownloads,
    retryAllFailedDownloads,
    clearCompletedDownloads,
    verifyDownloads,
    cleanCorruptedDownloads,
    syncRemoteManifest,
    clearCache: clearCloudCache,
  } = useCloudMedia();
  const [driveSetupOpen, setDriveSetupOpen] = useState(false);
  const [verifyingCache, setVerifyingCache] = useState(false);
  const [proxyDraft, setProxyDraft] = useState(cloudConfig.proxyBaseUrl);
  const [b2Draft, setB2Draft] = useState(cloudConfig.b2PublicBaseUrl);
  const [folderDraft, setFolderDraft] = useState(cloudConfig.rootFolderId);
  const [remoteIndexDraft, setRemoteIndexDraft] = useState(
    cloudConfig.remoteIndexUrl
  );
  const [driveKeyDraft, setDriveKeyDraft] = useState(cloudConfig.driveApiKey);
  const [cloudSavedMsg, setCloudSavedMsg] = useState<string | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...progress.userProfile,
      name: name.trim() || 'IIT JEE Aspirant',
      tagline: tagline.trim().slice(0, 100),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handlePickSettingsPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const compressed = await compressProfilePhotoFile(file);
    if (compressed) {
      onUpdateProfile({
        ...progress.userProfile,
        avatarDataUrl: compressed,
      });
    }
  };

  const connectedGoogleEmail = progress.userProfile.googleEmail?.trim();

  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-3xl mx-auto">
      <section className="rounded-3xl bg-gradient-to-r from-[#102238] via-[#0B1729] to-[#080E1B] border border-sky-500/35 p-5 sm:p-7">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-sky-400 text-slate-950 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Settings</h2>
            <p className="text-sm text-sky-100/80">
              Profile details, exam target, mentor track & app preferences
            </p>
          </div>
        </div>
      </section>

      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4"
      >
        <h3 className="text-base font-bold text-white">Student Profile</h3>

        {/* Profile Photo Picker */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="w-16 h-16 rounded-full ring-2 ring-amber-400/85 overflow-hidden bg-slate-800 shrink-0">
            {progress.userProfile.avatarDataUrl ? (
              <img
                src={progress.userProfile.avatarDataUrl}
                alt={progress.userProfile.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-slate-700 text-amber-300 font-bold text-xl">
                {(progress.userProfile.name || 'B').charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Camera className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>Change Photo</span>
            </button>

            {progress.userProfile.avatarDataUrl && (
              <button
                type="button"
                onClick={() =>
                  onUpdateProfile({
                    ...progress.userProfile,
                    avatarDataUrl: undefined,
                  })
                }
                className="min-h-[40px] px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-bold text-rose-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            )}

            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePickSettingsPhoto}
              className="hidden"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <label className="text-xs font-semibold text-slate-300 space-y-1.5">
            <span>Apna Naam</span>
            <input
              type="text"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#060912] border border-white/10 focus:border-amber-400/60 focus:outline-none text-sm text-white"
            />
          </label>
          <label className="text-xs font-semibold text-slate-300 space-y-1.5">
            <span>Apna tagline</span>
            <input
              type="text"
              maxLength={100}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Apna tagline"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#060912] border border-white/10 focus:border-amber-400/60 focus:outline-none text-sm text-white placeholder:text-slate-500"
            />
          </label>
        </div>

        {/* Google Account Option */}
        <div className="space-y-1.5">
          {connectedGoogleEmail ? (
            <div className="w-full sm:w-fit min-h-[42px] px-4 py-2 rounded-xl bg-[#060912] border border-emerald-400/35 text-xs font-semibold text-slate-100 flex items-center">
              {connectedGoogleEmail}
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setGoogleHintVisible((prev) => !prev)}
                className="w-full sm:w-fit min-h-[42px] px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-1.7H12z"
                  />
                  <path
                    fill="#34A853"
                    d="M3.2 7.3l3.2 2.4C7.3 7.6 9.5 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2 12 2 8.1 2 4.8 4.2 3.2 7.3z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M12 22c2.5 0 4.6-.8 6.2-2.3l-2.9-2.3c-.8.6-1.9 1-3.3 1-2.5 0-4.7-1.7-5.5-4.1l-3.2 2.5C4.9 19.9 8.2 22 12 22z"
                  />
                  <path
                    fill="#4285F4"
                    d="M21.6 12.2c0-.7-.1-1.2-.2-1.7H12v3.9h5.4c-.3 1.3-1.1 2.4-2.1 3l2.9 2.3c1.7-1.6 3.4-4 3.4-7.5z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
              {googleHintVisible && (
                <p className="text-[11px] text-amber-200/90">
                  Google login abhi connect nahi hai — option jald activate hoga.
                </p>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer transition-colors"
          >
            Save Profile
          </button>
          {savedNotice && (
            <span className="text-sm font-medium text-emerald-300 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Profile updated
            </span>
          )}
        </div>
      </form>

      <section className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4">
        <h3 className="text-base font-bold text-white">Exam & Track</h3>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-400">Your Exam</div>
          <div className="grid grid-cols-3 gap-2">
            {(['IIT JEE', 'JEE Main', 'JEE Advanced'] as ExamTarget[]).map((target) => {
              const active = progress.examTarget === target;
              return (
                <button
                  key={target}
                  type="button"
                  onClick={() => onChangeExamTarget(target)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-[#060912] text-slate-200 border-white/10 hover:border-amber-400/40'
                  }`}
                >
                  {target}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-400">Mentor Track</div>
          <div className="grid grid-cols-3 gap-2">
            {(['11th', '12th', 'DROPPER'] as MentorTrack[]).map((track) => {
              const active = progress.mentorTrack === track;
              return (
                <button
                  key={track}
                  type="button"
                  onClick={() => onSelectMentorTrack(track)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                      : 'bg-[#060912] text-slate-200 border-white/10 hover:border-cyan-400/40'
                  }`}
                >
                  {track}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {progress.soundEffectsEnabled ? (
              <Volume2 className="w-5 h-5 text-emerald-300" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400" />
            )}
            <div>
              <div className="text-sm font-semibold text-white">Sound Effects</div>
              <div className="text-xs text-slate-400">
                Coin game & drill feedback audio
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={progress.soundEffectsEnabled}
            onClick={() => onToggleSoundEffects(!progress.soundEffectsEnabled)}
            className={`min-w-[64px] min-h-[38px] px-3 rounded-xl font-bold text-xs cursor-pointer transition-colors ${
              progress.soundEffectsEnabled
                ? 'bg-emerald-400 text-slate-950'
                : 'bg-white/10 text-slate-300'
            }`}
          >
            {progress.soundEffectsEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Wifi
              className={`w-5 h-5 shrink-0 ${
                progress.lowDataMode || isWeakConnection
                  ? 'text-amber-300'
                  : 'text-sky-300'
              }`}
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white">
                Low-Data Mode
              </div>
              <div className="text-xs text-slate-400">
                Uses lighter thumbnails &amp; 240p videos on weak networks (
                {isOnline ? effectiveType.toUpperCase() : 'Offline'})
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={Boolean(progress.lowDataMode)}
            onClick={() => onToggleLowDataMode(!progress.lowDataMode)}
            className={`min-w-[64px] min-h-[38px] px-3 rounded-xl font-bold text-xs cursor-pointer transition-colors shrink-0 ${
              progress.lowDataMode
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/10 text-slate-300'
            }`}
          >
            {progress.lowDataMode ? 'ON' : 'AUTO'}
          </button>
        </div>

        <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-white">
              Offline Study Cache
            </div>
            <div className="text-xs text-slate-400">
              {isNativeBundled
                ? 'App assets are bundled inside this Android app (offline ready).'
                : allScreensWarmed && isOfflineReady
                  ? 'All chapters, PYQs, mock tests, and PDF reader are saved on this device.'
                  : 'Save every study screen so students can study without internet.'}{' '}
              {isOnline
                ? 'Internet connected — cloud downloads available.'
                : 'Internet disconnected — cloud content unavailable until online.'}
            </div>
          </div>

          <button
            type="button"
            disabled={isPreparing || (!isOnline && !isNativeBundled)}
            onClick={() => {
              if ((isOnline || isNativeBundled) && !isPreparing) {
                prepareAllScreensOffline().catch(() => {});
              }
            }}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer disabled:opacity-60 ${
              bundledAssetsAvailable
                ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30'
                : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
            }`}
          >
            {isPreparing ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : bundledAssetsAvailable ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>
              {isPreparing
                ? 'Saving Offline...'
                : isNativeBundled
                  ? 'Bundled · Verify'
                  : allScreensWarmed && isOfflineReady
                    ? 'Offline Ready · Refresh'
                    : 'Save All Offline'}
            </span>
          </button>
        </div>

        {onResumeLastRoute && lastOpenedRouteLabel && (
          <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <History className="w-5 h-5 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">
                  Resume Last Study Screen
                </div>
                <div className="text-xs text-slate-400 truncate">
                  Last opened: {lastOpenedRouteLabel}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onResumeLastRoute}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shrink-0 cursor-pointer transition-colors"
            >
              Resume
            </button>
          </div>
        )}

        {!isInstalled && (isInstallable || isIOS) && (
          <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-white">
                Install App For Offline Study
              </div>
              <div className="text-xs text-slate-400">
                Save Bhartea on your home screen for fast loading with or without internet.
              </div>
            </div>

            <PWAInstallButton variant="compact" />
          </div>
        )}

        <div className="pt-3 border-t border-white/10 space-y-3">
          {/* Device Storage Usage & Available Space */}
          <div className="rounded-xl bg-[#060912] border border-white/10 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <HardDrive className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>Device Storage &amp; Offline Vault</span>
              </div>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  storageInfo.isPersisted
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                    : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                }`}
              >
                {storageInfo.isPersisted
                  ? 'Persistent Storage Protected'
                  : 'Standard Storage'}
              </span>
            </div>

            {storageInfo.supported && storageInfo.quotaBytes > 0 && (
              <div className="space-y-1">
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      storageInfo.percentUsed >= 85
                        ? 'bg-rose-400'
                        : storageInfo.percentUsed >= 60
                          ? 'bg-amber-400'
                          : 'bg-cyan-400'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.max(storageInfo.percentUsed, storageInfo.usageBytes > 0 ? 2 : 0))}%`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono-tabular">
                  <span>
                    Used: <strong className="text-slate-200">{storageInfo.formattedUsage}</strong> / {storageInfo.formattedQuota}
                  </span>
                  <span>
                    Available: <strong className="text-emerald-300">{storageInfo.formattedAvailable}</strong>
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
              <div className="rounded-lg bg-[#0B0F1A] border border-white/10 px-2.5 py-2">
                <div className="text-slate-400">Offline Media</div>
                <div className="text-white font-bold font-mono-tabular mt-0.5">
                  {storageInfo.offlineMediaCount} · {storageInfo.formattedOfflineMedia}
                </div>
              </div>
              <div className="rounded-lg bg-[#0B0F1A] border border-white/10 px-2.5 py-2">
                <div className="text-slate-400">Incomplete</div>
                <div className="text-white font-bold font-mono-tabular mt-0.5">
                  {storageInfo.partialCount} · {storageInfo.formattedPartial}
                </div>
              </div>
              <div className="rounded-lg bg-[#0B0F1A] border border-white/10 px-2.5 py-2 col-span-2 sm:col-span-1">
                <div className="text-slate-400">App Assets · Network</div>
                <div className="text-emerald-300 font-bold mt-0.5">
                  {isNativeBundled
                    ? 'Bundled'
                    : bundledAssetsAvailable
                      ? 'Cached'
                      : 'Not Cached'}{' '}
                  · {isOnline ? 'Online' : 'Offline'}
                </div>
              </div>
            </div>

            {storageInfo.supported &&
              storageInfo.quotaBytes > 0 &&
              (storageInfo.percentUsed >= 85 ||
                storageInfo.availableBytes < 100 * 1024 * 1024) && (
                <div className="rounded-lg bg-rose-500/15 border border-rose-400/40 px-3 py-2 flex items-start gap-2 text-[11px] text-rose-200">
                  <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                  <span>
                    Device storage is running low ({storageInfo.formattedAvailable}{' '}
                    free). Existing downloads are safe and will not be deleted
                    automatically — remove old files manually if needed.
                  </span>
                </div>
              )}

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Downloaded files stay inside app-private storage, but uninstalling
              the app or Android Clear Data removes them.
            </p>
          </div>

          {/* Automatic First-Open & Wi-Fi-Only Download Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[#060912] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">
                  Auto Download on First Open
                </div>
                <div className="text-[11px] text-slate-400">
                  Off karne par sirf manual button se download hoga.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={downloadPrefs.autoDownloadOnOpen}
                onClick={() =>
                  updateDownloadPrefs({
                    autoDownloadOnOpen: !downloadPrefs.autoDownloadOnOpen,
                  })
                }
                className={`min-h-[34px] px-3 py-1 rounded-xl text-[11px] font-extrabold shrink-0 transition-colors cursor-pointer ${
                  downloadPrefs.autoDownloadOnOpen
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-white/10 text-slate-300 border border-white/15'
                }`}
              >
                {downloadPrefs.autoDownloadOnOpen ? 'ON' : 'MANUAL'}
              </button>
            </div>

            <div className="rounded-xl bg-[#060912] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">
                  Wi-Fi-Only Downloads
                </div>
                <div className="text-[11px] text-slate-400">
                  Mobile data bachane ke liye sirf Wi-Fi par download.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={downloadPrefs.wifiOnlyDownloads}
                onClick={() =>
                  updateDownloadPrefs({
                    wifiOnlyDownloads: !downloadPrefs.wifiOnlyDownloads,
                  })
                }
                className={`min-h-[34px] px-3 py-1 rounded-xl text-[11px] font-extrabold shrink-0 transition-colors cursor-pointer ${
                  downloadPrefs.wifiOnlyDownloads
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-white/10 text-slate-300 border border-white/15'
                }`}
              >
                {downloadPrefs.wifiOnlyDownloads ? 'WI-FI' : 'ANY NET'}
              </button>
            </div>
          </div>

          {/* Large File Warning Threshold */}
          <div className="rounded-xl bg-[#060912] border border-white/10 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="text-xs font-bold text-white">
                Large File Confirmation
              </div>
              <div className="text-[11px] text-slate-400">
                Ask before downloading single files larger than this limit.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {[10, 25, 50, 100, 0].map((mb) => {
                const active = downloadPrefs.largeFileWarningMb === mb;
                return (
                  <button
                    key={mb}
                    type="button"
                    onClick={() =>
                      updateDownloadPrefs({ largeFileWarningMb: mb })
                    }
                    className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/10 hover:bg-white/15 text-slate-200 border border-white/10'
                    }`}
                  >
                    {mb === 0 ? 'Off' : `${mb} MB`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Download Queue */}
          {downloadTasks.length > 0 && (
            <div className="rounded-xl bg-[#060912] border border-cyan-400/25 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-cyan-200">
                  Download Queue ({downloadTasks.length})
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {downloadTasks.some(
                    (t) => t.status === 'downloading' || t.status === 'queued'
                  ) && (
                    <button
                      type="button"
                      onClick={pauseAllDownloads}
                      className="min-h-[30px] px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pause className="w-3 h-3" />
                      <span>Pause All</span>
                    </button>
                  )}
                  {downloadTasks.some((t) => t.status === 'paused') && (
                    <button
                      type="button"
                      onClick={() => resumeAllDownloads(false)}
                      className="min-h-[30px] px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-[11px] font-bold text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      <span>Resume All</span>
                    </button>
                  )}
                  {downloadTasks.some((t) => t.status === 'failed') && (
                    <button
                      type="button"
                      onClick={retryAllFailedDownloads}
                      className="min-h-[30px] px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-[11px] font-bold text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Retry Failed</span>
                    </button>
                  )}
                  {downloadTasks.some(
                    (t) => t.status === 'completed' || t.status === 'cancelled'
                  ) && (
                    <button
                      type="button"
                      onClick={clearCompletedDownloads}
                      className="min-h-[30px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-slate-200 cursor-pointer"
                    >
                      Clear Done
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {downloadTasks.map((task) => {
                  const pct =
                    task.status === 'completed'
                      ? 100
                      : Math.min(100, Math.max(0, Math.round(task.percent)));
                  return (
                    <div
                      key={task.id}
                      className="rounded-lg bg-[#0B0F1A] border border-white/10 p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">
                            {task.item.title}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono-tabular">
                            {task.status === 'completed'
                              ? 'Verified Offline'
                              : task.status === 'awaiting-confirm'
                                ? `Confirm required${task.totalBytes > 0 ? ` · ${formatBytesCompact(task.totalBytes)}` : ''}`
                                : task.status === 'paused'
                                  ? `Paused · ${pct}%${task.totalBytes > 0 ? ` (${formatBytesCompact(task.totalBytes)})` : ''}${task.errorMessage ? ` · ${task.errorMessage}` : ''}`
                                  : task.status === 'downloading'
                                    ? `Downloading · ${pct}%${task.totalBytes > 0 ? ` (${formatBytesCompact(task.totalBytes)})` : ''}`
                                    : task.status === 'queued'
                                      ? `Queued${task.totalBytes > 0 ? ` · ${formatBytesCompact(task.totalBytes)}` : ''}`
                                      : task.errorMessage || 'Failed'}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {task.status === 'awaiting-confirm' && (
                            <button
                              type="button"
                              onClick={() =>
                                confirmLargeDownload(task.id, false)
                              }
                              className="h-7 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                            >
                              Confirm
                              {task.totalBytes > 0
                                ? ` (${formatBytesCompact(task.totalBytes)})`
                                : ''}
                            </button>
                          )}
                          {(task.status === 'downloading' ||
                            task.status === 'queued') && (
                            <button
                              type="button"
                              aria-label={`Pause ${task.item.title}`}
                              onClick={() => pauseDownload(task.id)}
                              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                            >
                              <Pause className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {task.status === 'paused' &&
                            task.errorMessage
                              ?.toLowerCase()
                              .includes('wi-fi') && (
                              <button
                                type="button"
                                onClick={() => resumeDownload(task.id, true)}
                                className="h-7 px-2 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/35 text-amber-200 text-[10px] font-bold cursor-pointer"
                              >
                                Use Data
                              </button>
                            )}
                          {task.status === 'paused' && (
                            <button
                              type="button"
                              aria-label={`Resume ${task.item.title}`}
                              onClick={() => resumeDownload(task.id, false)}
                              className="w-7 h-7 rounded-lg bg-cyan-400/20 hover:bg-cyan-400/30 text-cyan-200 flex items-center justify-center cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {task.status === 'failed' && (
                            <button
                              type="button"
                              aria-label={`Retry ${task.item.title}`}
                              onClick={() => retryDownload(task.id, false)}
                              className="w-7 h-7 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 flex items-center justify-center cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {task.status !== 'completed' && (
                            <button
                              type="button"
                              aria-label={`Cancel ${task.item.title}`}
                              onClick={() => cancelDownload(task.id)}
                              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {task.status !== 'completed' && (
                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-200 ${
                              task.status === 'failed'
                                ? 'bg-rose-400'
                                : task.status === 'paused'
                                  ? 'bg-amber-400'
                                  : 'bg-cyan-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-white">
                Offline Media &amp; Drive Cache
              </div>
              <div className="text-xs text-slate-400">
                {cloudStats.count > 0
                  ? `${cloudStats.count} cached PDFs/Images (${cloudStats.formattedSize}) saved inside their original chapters.`
                  : 'Downloaded PDFs & compressed images stay inside their original chapters for offline reading.'}
              </div>
              {lastIntegrityReport && (
                <div className="text-[11px] mt-1 font-semibold text-emerald-300">
                  Last check: {lastIntegrityReport.validCount}/
                  {lastIntegrityReport.total} verified
                  {lastIntegrityReport.corruptedIds.length +
                    lastIntegrityReport.missingIds.length >
                  0
                    ? ` · ${
                        lastIntegrityReport.corruptedIds.length +
                        lastIntegrityReport.missingIds.length
                      } issue(s) found`
                    : ' · All files healthy'}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {cloudStats.count > 0 && (
                <button
                  type="button"
                  disabled={verifyingCache}
                  onClick={async () => {
                    setVerifyingCache(true);
                    await verifyDownloads();
                    setVerifyingCache(false);
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-xs font-bold text-emerald-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{verifyingCache ? 'Checking...' : 'Verify Files'}</span>
                </button>
              )}

              {lastIntegrityReport &&
                lastIntegrityReport.corruptedIds.length +
                  lastIntegrityReport.missingIds.length >
                  0 && (
                  <button
                    type="button"
                    onClick={() => {
                      void cleanCorruptedDownloads([
                        ...lastIntegrityReport.corruptedIds,
                        ...lastIntegrityReport.missingIds,
                      ]);
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-bold text-amber-200 cursor-pointer"
                  >
                    Clean Corrupted
                  </button>
                )}

              <button
                type="button"
                onClick={() => setDriveSetupOpen((prev) => !prev)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-200 cursor-pointer"
              >
                {driveSetupOpen ? 'Hide Cloud Setup' : 'Cloud / B2 / Drive Setup'}
              </button>

              {cloudStats.count > 0 &&
                (!confirmClearMedia ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearMedia(true)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-bold text-rose-200 cursor-pointer"
                  >
                    Clear Media ({cloudStats.formattedSize})
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmClearMedia(false)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClearMedia(false);
                        void clearCloudCache();
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-xs font-bold text-white cursor-pointer"
                    >
                      Confirm Clear
                    </button>
                  </div>
                ))}
            </div>
          </div>

          {driveSetupOpen && (
            <div className="rounded-xl bg-[#060912] border border-white/10 p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-slate-300 space-y-1">
                  <span>
                    Cloudflare CDN / Worker URL (Zero-Cost Bandwidth)
                  </span>
                  <input
                    type="url"
                    value={proxyDraft}
                    onChange={(e) => setProxyDraft(e.target.value)}
                    placeholder="https://cdn.yoursite.com  ya  https://...workers.dev"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0F1A] border border-white/10 focus:border-cyan-400/60 focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-300 space-y-1">
                  <span>
                    Backblaze B2 Bucket / Public Base URL (10GB Free)
                  </span>
                  <input
                    type="text"
                    value={b2Draft}
                    onChange={(e) => setB2Draft(e.target.value)}
                    placeholder="https://f005.backblazeb2.com/file/bhartea-notes"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0F1A] border border-white/10 focus:border-cyan-400/60 focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                </label>
              </div>

              <label className="block text-xs font-semibold text-slate-300 space-y-1">
                <span>Root Folder Link, ID ya B2 Prefix (e.g. b2:physics)</span>
                <input
                  type="text"
                  value={folderDraft}
                  onChange={(e) => setFolderDraft(e.target.value)}
                  placeholder="https://drive.google.com/drive/folders/...  ya  b2:physics"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0F1A] border border-white/10 focus:border-cyan-400/60 focus:outline-none text-xs text-white placeholder:text-slate-500"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-slate-300 space-y-1">
                  <span>Remote Cloud Index JSON URL (B2 / Cloudflare)</span>
                  <input
                    type="url"
                    value={remoteIndexDraft}
                    onChange={(e) => setRemoteIndexDraft(e.target.value)}
                    placeholder="https://cdn.yoursite.com/manifest.json"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0F1A] border border-white/10 focus:border-cyan-400/60 focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-300 space-y-1">
                  <span>Read-Only Drive API Key (Optional)</span>
                  <input
                    type="password"
                    value={driveKeyDraft}
                    onChange={(e) => setDriveKeyDraft(e.target.value)}
                    placeholder="AIza... (Optional)"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0F1A] border border-white/10 focus:border-cyan-400/60 focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    updateCloudConfig({
                      proxyBaseUrl: proxyDraft,
                      b2PublicBaseUrl: b2Draft,
                      rootFolderId: folderDraft,
                      remoteIndexUrl: remoteIndexDraft,
                      driveApiKey: driveKeyDraft,
                    });
                    setCloudSavedMsg('Saved!');
                    window.setTimeout(() => setCloudSavedMsg(null), 2200);
                  }}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Save Cloud Config
                </button>

                {remoteIndexDraft.trim() && isOnline && (
                  <button
                    type="button"
                    onClick={async () => {
                      updateCloudConfig({
                        proxyBaseUrl: proxyDraft,
                        b2PublicBaseUrl: b2Draft,
                        rootFolderId: folderDraft,
                        remoteIndexUrl: remoteIndexDraft,
                        driveApiKey: driveKeyDraft,
                      });
                      const ok = await syncRemoteManifest(true);
                      setCloudSavedMsg(ok ? 'Index Synced!' : 'Sync failed');
                      window.setTimeout(() => setCloudSavedMsg(null), 2400);
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs font-bold text-emerald-200 cursor-pointer"
                  >
                    Sync Index
                  </button>
                )}

                {(folderDraft.trim() || cloudConfig.rootFolderId) && (
                  <button
                    type="button"
                    onClick={() => {
                      updateCloudConfig({
                        proxyBaseUrl: proxyDraft,
                        b2PublicBaseUrl: b2Draft,
                        rootFolderId: folderDraft,
                        remoteIndexUrl: remoteIndexDraft,
                        driveApiKey: driveKeyDraft,
                      });
                      void openCloudFolder(
                        folderDraft.trim() || cloudConfig.rootFolderId,
                        'Cloud Study Folder'
                      );
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white cursor-pointer"
                  >
                    Open Folder
                  </button>
                )}

                {cloudSavedMsg && (
                  <span className="text-xs font-semibold text-emerald-300">
                    {cloudSavedMsg}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl bg-[#0B0F1A] border border-rose-500/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-white">Reset Local Study Data</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Clears saved drill history, bookmarks, notes, and custom settings on this device.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-bold text-rose-200 inline-flex items-center gap-2 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Data</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/5 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onResetAllProgress();
                setConfirmReset(false);
                setName('IIT JEE Aspirant');
                setTagline('');
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-xs font-bold text-white cursor-pointer"
            >
              Confirm Reset
            </button>
          </div>
        )}
      </section>
    </main>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Share App                                                               */
/* -------------------------------------------------------------------------- */

export const ShareAppView: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [sharedMsg, setSharedMsg] = useState<string | null>(null);

  const shareUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://gurukul-bhartea.app';
  const shareText = `Study IIT JEE Physics, Chemistry & Mathematics with chapter drills, PYQs, CBT tests, and audio books on Gurukul Bhartea: ${shareUrl}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(shareText).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Gurukul Bhartea — IIT JEE Prep',
          text: shareText,
          url: shareUrl,
        });
        setSharedMsg('Shared successfully.');
      } catch {
        // User cancelled native share sheet
      }
    } else {
      handleCopy();
      setSharedMsg('Invite link copied to clipboard.');
    }
  };

  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-3xl mx-auto">
      <section className="rounded-3xl bg-gradient-to-r from-[#092E2B] via-[#061D1B] to-[#080E1B] border border-teal-400/35 p-5 sm:p-7">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-teal-400 text-slate-950 flex items-center justify-center shrink-0">
            <Share2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Share Gurukul Bhartea</h2>
            <p className="text-sm text-teal-100/80">
              Invite friends preparing for IIT JEE Main & Advanced
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4">
        <div className="rounded-xl bg-[#060912] border border-white/10 p-4 text-sm text-slate-200 leading-relaxed">
          {shareText}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleNativeShare}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Share2 className="w-4 h-4" />
            <span>Share Now</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Invite Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Invite Text</span>
              </>
            )}
          </button>
        </div>

        {sharedMsg && <p className="text-sm text-emerald-300">{sharedMsg}</p>}
      </section>
    </main>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Rate Us                                                                 */
/* -------------------------------------------------------------------------- */

export const RateUsView: React.FC<{
  currentRating?: number;
  onSaveRating: (stars: number) => void;
}> = ({ currentRating, onSaveRating }) => {
  const [stars, setStars] = useState<number>(currentRating || 5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const tags = [
    'Chapter Drills',
    'PYQ Question Bank',
    'CBT Test Mode',
    'Book Store & Audio',
    'Clean Dark UI',
  ];

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = () => {
    onSaveRating(stars);
    setSubmitted(true);
  };

  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-3xl mx-auto">
      <section className="rounded-3xl bg-gradient-to-r from-[#2D1A06] via-[#1B1005] to-[#0D1326] border border-amber-400/35 p-5 sm:p-7">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
            <Star className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Rate Gurukul Bhartea</h2>
            <p className="text-sm text-amber-100/80">
              Let us know how your JEE study experience feels
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-6 space-y-5 text-center">
        <div className="flex items-center justify-center gap-2.5">
          {[1, 2, 3, 4, 5].map((value) => {
            const active = value <= stars;
            return (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setStars(value);
                  setSubmitted(false);
                }}
                aria-label={`Rate ${value} star${value > 1 ? 's' : ''}`}
                className="min-w-[48px] min-h-[48px] rounded-xl bg-[#060912] border border-white/10 hover:border-amber-400/50 flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              >
                <Star
                  className={`w-6 h-6 ${
                    active ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <p className="text-sm font-semibold text-slate-200">
          Selected Rating: <span className="text-amber-300 font-mono-tabular">{stars} / 5</span>
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {tags.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-[#060912] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer transition-colors"
          >
            Submit Rating
          </button>
        </div>

        {submitted && (
          <p className="text-sm font-medium text-emerald-300">
            Thank you for rating Gurukul Bhartea {stars}/5!
          </p>
        )}
      </section>
    </main>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Give us Feedback                                                        */
/* -------------------------------------------------------------------------- */

export const FeedbackView: React.FC<{
  feedbackHistory: FeedbackEntry[];
  onAddFeedback: (entry: FeedbackEntry) => void;
}> = ({ feedbackHistory, onAddFeedback }) => {
  const [category, setCategory] = useState('Feature Request');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    onAddFeedback({
      id: `fb-${Date.now()}`,
      category,
      message: message.trim(),
      createdAt: new Date().toISOString(),
    });
    setMessage('');
    setSubmitted(true);
    window.setTimeout(() => setSubmitted(false), 2500);
  };

  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-3xl mx-auto">
      <section className="rounded-3xl bg-gradient-to-r from-[#082A1E] via-[#061C14] to-[#080E1B] border border-emerald-400/35 p-5 sm:p-7">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0">
            <MessageSquareHeart className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Give us Feedback</h2>
            <p className="text-sm text-emerald-100/80">
              Report question issues, request chapters, or suggest improvements
            </p>
          </div>
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4"
      >
        <label className="block text-xs font-semibold text-slate-300 space-y-1.5">
          <span>Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#060912] border border-white/10 focus:border-amber-400/60 focus:outline-none text-sm text-white"
          >
            <option value="Feature Request">Feature Request</option>
            <option value="Question / Answer Fix">Question / Answer Fix</option>
            <option value="Bug Report">Bug Report</option>
            <option value="General Feedback">General Feedback</option>
          </select>
        </label>

        <label className="block text-xs font-semibold text-slate-300 space-y-1.5">
          <span>Your Feedback</span>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe what you liked or what we should improve..."
            className="w-full px-4 py-3 rounded-xl bg-[#060912] border border-white/10 focus:border-amber-400/60 focus:outline-none text-sm text-white placeholder:text-slate-500"
          />
        </label>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer transition-colors"
          >
            Submit Feedback
          </button>
          {submitted && (
            <span className="text-sm font-medium text-emerald-300">
              Feedback saved! Thank you.
            </span>
          )}
        </div>
      </form>

      {feedbackHistory.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-white px-1">
            Submitted Feedback ({feedbackHistory.length})
          </h3>
          {feedbackHistory.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-4 space-y-1"
            >
              <div className="text-xs text-emerald-300 font-medium">
                {item.category} · {new Date(item.createdAt).toLocaleDateString()}
              </div>
              <p className="text-sm text-slate-200">{item.message}</p>
            </div>
          ))}
        </section>
      )}
    </main>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. Our Apps                                                                */
/* -------------------------------------------------------------------------- */

export const OurAppsView: React.FC<{
  onNavigate: (route: ActiveRoute) => void;
}> = ({ onNavigate }) => {
  const modules: {
    id: string;
    name: string;
    desc: string;
    route: ActiveRoute;
    Icon: React.FC<{ className?: string }>;
    accent: string;
  }[] = [
    {
      id: 'app-practice',
      name: 'Bhartea Subject Drills',
      desc: 'Chapter-wise Physics, Chemistry & Mathematics practice sets',
      route: { view: 'home' },
      Icon: BookOpen,
      accent: 'bg-blue-500/20 border-blue-400/40 text-blue-300',
    },
    {
      id: 'app-pyq',
      name: 'JEE PYQ Vault',
      desc: 'Previous year shift questions sorted by chapter and topic',
      route: { view: 'pyq' },
      Icon: FileText,
      accent: 'bg-violet-500/20 border-violet-400/40 text-violet-300',
    },
    {
      id: 'app-test',
      name: 'CBT Test Arena',
      desc: 'Timed JEE Main & Advanced shift papers with +4/-1 scoring',
      route: { view: 'test' },
      Icon: ClipboardCheck,
      accent: 'bg-cyan-500/20 border-cyan-400/40 text-cyan-300',
    },
    {
      id: 'app-store',
      name: 'Bhartea Book Store',
      desc: 'Unlock JEE guides and motivational stories with earned coins',
      route: { view: 'store' },
      Icon: ShoppingBag,
      accent: 'bg-amber-500/20 border-amber-400/40 text-amber-300',
    },
    {
      id: 'app-library',
      name: 'Bhartea Library & Audio Reader',
      desc: 'Read purchased books with Hindi/English audio narration & PDF export',
      route: { view: 'library' },
      Icon: Library,
      accent: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300',
    },
    {
      id: 'app-game',
      name: 'Coin Average Game',
      desc: 'Quick mental math sprint to earn study coins for the store',
      route: { view: 'coin-game' },
      Icon: Gamepad2,
      accent: 'bg-orange-500/20 border-orange-400/40 text-orange-300',
    },
    {
      id: 'app-space',
      name: 'Classroom Upload Space',
      desc: 'Save personal formula sheets, board photos & revision notes',
      route: { view: 'classroom' },
      Icon: Sparkles,
      accent: 'bg-rose-500/20 border-rose-400/40 text-rose-300',
    },
  ];

  return (
    <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-4xl mx-auto">
      <section className="rounded-3xl bg-gradient-to-r from-[#131C3A] via-[#0B1228] to-[#080C18] border border-blue-400/35 p-5 sm:p-7">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-400 text-slate-950 flex items-center justify-center shrink-0">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Our Apps & Modules</h2>
            <p className="text-sm text-blue-100/80">
              All Gurukul Bhartea study tools in one unified learning workspace
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {modules.map(({ id, name, desc, route, Icon, accent }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(route)}
            className="rounded-2xl bg-[#0B0F1A] hover:bg-[#10172B] border border-white/10 hover:border-amber-400/40 p-4 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-start gap-3 min-w-0">
              <span
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accent}`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-white">{name}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{desc}</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          </button>
        ))}
      </div>
    </main>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. Persistent 6-Icon Bar + Others & All 5 Dedicated Pages                  */
/* -------------------------------------------------------------------------- */

type OthersTabView =
  | 'others'
  | 'about-us'
  | 'contact-us'
  | 'privacy-policy'
  | 'terms-conditions'
  | 'refunds-policy';

const OTHERS_TABS: {
  view: OthersTabView;
  label: string;
  Icon: React.FC<{ className?: string }>;
  activeBoxClass: string;
  idleBoxClass: string;
}[] = [
  {
    view: 'others',
    label: 'Others',
    Icon: LayoutGrid,
    activeBoxClass:
      'bg-amber-400 border-amber-200 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.45)]',
    idleBoxClass:
      'bg-amber-500/15 border-amber-400/35 text-amber-300',
  },
  {
    view: 'about-us',
    label: 'About Us',
    Icon: Info,
    activeBoxClass:
      'bg-amber-400 border-amber-200 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.45)]',
    idleBoxClass:
      'bg-amber-500/15 border-amber-400/35 text-amber-300',
  },
  {
    view: 'contact-us',
    label: 'Contact Us',
    Icon: PhoneCall,
    activeBoxClass:
      'bg-emerald-400 border-emerald-200 text-slate-950 shadow-[0_0_12px_rgba(52,211,153,0.45)]',
    idleBoxClass:
      'bg-emerald-500/15 border-emerald-400/35 text-emerald-300',
  },
  {
    view: 'privacy-policy',
    label: 'Privacy Policy',
    Icon: ShieldCheck,
    activeBoxClass:
      'bg-cyan-400 border-cyan-200 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.45)]',
    idleBoxClass:
      'bg-cyan-500/15 border-cyan-400/35 text-cyan-300',
  },
  {
    view: 'terms-conditions',
    label: 'Terms & Conditions',
    Icon: FileCheck2,
    activeBoxClass:
      'bg-blue-400 border-blue-200 text-slate-950 shadow-[0_0_12px_rgba(96,165,250,0.45)]',
    idleBoxClass:
      'bg-blue-500/15 border-blue-400/35 text-blue-300',
  },
  {
    view: 'refunds-policy',
    label: 'Refunds Policy',
    Icon: RefreshCw,
    activeBoxClass:
      'bg-rose-400 border-rose-200 text-slate-950 shadow-[0_0_12px_rgba(251,113,133,0.45)]',
    idleBoxClass:
      'bg-rose-500/15 border-rose-400/35 text-rose-300',
  },
];

const OthersTopIconBar: React.FC<{
  activeView: OthersTabView;
  onNavigate: (route: ActiveRoute) => void;
}> = ({ activeView, onNavigate }) => {
  return (
    <nav
      aria-label="Others Navigation Options"
      className="sticky top-14 sm:top-16 z-30 w-full bg-[#0D1326] border-b border-amber-500/25 shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
    >
      <div className="w-full max-w-4xl mx-auto px-1.5 sm:px-5 lg:px-6 py-2">
        <div className="grid grid-cols-6 gap-1 sm:gap-2">
          {OTHERS_TABS.map(({ view, label, Icon, activeBoxClass, idleBoxClass }) => {
            const isActive = activeView === view;
            return (
              <button
                key={view}
                type="button"
                onClick={() => onNavigate({ view })}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[54px] sm:min-h-[60px] px-0.5 sm:px-2 py-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isActive
                    ? 'bg-amber-400/12 border-amber-400/60 text-amber-200'
                    : 'bg-white/[0.02] hover:bg-white/[0.06] border-white/10 text-slate-300'
                }`}
              >
                <span
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                    isActive ? activeBoxClass : idleBoxClass
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" aria-hidden="true" />
                </span>
                <span className="text-[8px] sm:text-[10.5px] font-bold leading-[1.15] text-center line-clamp-2">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export const OthersDirectoryView: React.FC<{
  onNavigate: (route: ActiveRoute) => void;
}> = ({ onNavigate }) => {
  const items: {
    view:
      | 'about-us'
      | 'contact-us'
      | 'privacy-policy'
      | 'terms-conditions'
      | 'refunds-policy';
    name: string;
    subtitle: string;
    Icon: React.FC<{ className?: string }>;
    accent: string;
  }[] = [
    {
      view: 'about-us',
      name: 'About Us',
      subtitle: 'Gurukul Bhartea mission, subjects, PYQs, and study ecosystem',
      Icon: Info,
      accent: 'bg-amber-500/20 border-amber-400/40 text-amber-300',
    },
    {
      view: 'contact-us',
      name: 'Contact Us',
      subtitle: 'Academic support email, student helpdesk & feedback desk',
      Icon: PhoneCall,
      accent: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300',
    },
    {
      view: 'privacy-policy',
      name: 'Privacy Policy',
      subtitle: 'How your local study history, notes, and profile are protected',
      Icon: ShieldCheck,
      accent: 'bg-cyan-500/20 border-cyan-400/40 text-cyan-300',
    },
    {
      view: 'terms-conditions',
      name: 'Terms & Conditions',
      subtitle: 'Guidelines for drills, CBT papers, coins, and study resources',
      Icon: FileCheck2,
      accent: 'bg-blue-500/20 border-blue-400/40 text-blue-300',
    },
    {
      view: 'refunds-policy',
      name: 'Refunds Policy',
      subtitle: '50% library book resell rules & gift card coin policy',
      Icon: RefreshCw,
      accent: 'bg-rose-500/20 border-rose-400/40 text-rose-300',
    },
  ];

  return (
    <>
      <OthersTopIconBar activeView="others" onNavigate={onNavigate} />
      <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-4 max-w-3xl mx-auto">
        <section className="rounded-2xl bg-gradient-to-r from-[#1A1328] via-[#110C1D] to-[#080B14] border border-amber-500/30 p-5">
          <h2 className="text-lg font-bold text-white">Others</h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Select any section above or below to view its page
          </p>
        </section>

        <div className="space-y-3">
          {items.map(({ view, name, subtitle, Icon, accent }) => (
            <button
              key={view}
              type="button"
              onClick={() => onNavigate({ view })}
              className="w-full min-h-[68px] rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-amber-400/45 p-4 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accent}`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-base font-bold text-white">{name}</div>
                  <div className="text-xs text-slate-400 mt-0.5 truncate">
                    {subtitle}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      </main>
    </>
  );
};

/* -------------------------------------------------------------------------- */
/* 9. Individual Dedicated Pages Under Others (With 6-Icon Bar Always Above)  */
/* -------------------------------------------------------------------------- */

export const AboutUsView: React.FC<{
  onNavigate: (route: ActiveRoute) => void;
}> = ({ onNavigate }) => {
  const quickModules: { label: string; detail: string; route: ActiveRoute }[] = [
    {
      label: 'Chapter-Wise PCM Drills',
      detail: 'Physics, Chemistry & Mathematics practice sets',
      route: { view: 'home' },
    },
    {
      label: '2019–2026 PYQ Bank',
      detail: 'Shift-verified JEE Main & Advanced questions',
      route: { view: 'pyq' },
    },
    {
      label: 'CBT Test Simulator',
      detail: 'Timed exam interface with +4 / -1 scoring',
      route: { view: 'test' },
    },
    {
      label: 'Bhartea Store & Library',
      detail: 'Study guides, motivational books & audio reader',
      route: { view: 'store' },
    },
  ];

  return (
    <>
      <OthersTopIconBar activeView="about-us" onNavigate={onNavigate} />
      <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-3xl mx-auto">
        <section className="rounded-3xl bg-gradient-to-r from-[#24160A] via-[#160D06] to-[#0B1020] border border-amber-400/35 p-5 sm:p-7">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">About Us</h2>
              <p className="text-sm text-amber-100/80">
                Gurukul Bhartea · Disciplined IIT JEE Preparation
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-amber-300">Our Mission</h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              Gurukul Bhartea is built for serious IIT JEE Main and Advanced aspirants seeking
              structured Physics, Chemistry, and Mathematics practice with instant accuracy
              insights and zero clutter.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-amber-300">Class Tracks</h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              Dedicated preparation pathways for Class 11th Foundation, Class 12th Boards + JEE,
              and Dropper Rank Booster students.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-amber-300">Independent Educational Platform</h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              Gurukul Bhartea is an independent self-study application and is not affiliated with,
              endorsed by, or an official service of NTA (National Testing Agency), any IIT, or
              any external coaching institute.
            </p>
          </div>
        </section>

        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-white px-1">
            Explore Gurukul Bhartea
          </h3>
          {quickModules.map((mod) => (
            <button
              key={mod.label}
              type="button"
              onClick={() => onNavigate(mod.route)}
              className="w-full min-h-[58px] rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-amber-400/40 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-bold text-white">{mod.label}</div>
                <div className="text-xs text-slate-400 mt-0.5">{mod.detail}</div>
              </div>
              <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
            </button>
          ))}
        </section>
      </main>
    </>
  );
};

export const ContactUsView: React.FC<{
  onNavigate: (route: ActiveRoute) => void;
}> = ({ onNavigate }) => {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText('support@gurukulbhartea.edu').catch(() => {});
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <>
      <OthersTopIconBar activeView="contact-us" onNavigate={onNavigate} />
      <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-3xl mx-auto">
        <section className="rounded-3xl bg-gradient-to-r from-[#082A1E] via-[#061B14] to-[#080E1B] border border-emerald-400/35 p-5 sm:p-7">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">Contact Us</h2>
              <p className="text-sm text-emerald-100/80">
                Student Support, Syllabus Queries & Voucher Helpdesk
              </p>
            </div>
          </div>
        </section>

        <div className="space-y-3">
          <button
            type="button"
            onClick={handleCopyEmail}
            className="w-full rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-emerald-400/45 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white">
                  {copiedEmail ? 'Email Copied!' : 'Support Email'}
                </div>
                <div className="text-xs text-slate-300 truncate mt-0.5">
                  support@gurukulbhartea.edu (Tap to copy)
                </div>
              </div>
            </div>
            {copiedEmail ? (
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <Copy className="w-4 h-4 text-slate-400 shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'feedback' })}
            className="w-full rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-amber-400/45 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
                <MessageSquareHeart className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white">Send Direct Feedback</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Report question corrections or request new features
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'redeem-gift-card' })}
            className="w-full rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-rose-400/45 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/35 text-rose-300 flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white">Gift Card & Voucher Help</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Redeem or verify your Gurukul Bhartea coin codes
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-rose-300 shrink-0" />
          </button>
        </div>
      </main>
    </>
  );
};

export const PrivacyPolicyView: React.FC<{
  onNavigate: (route: ActiveRoute) => void;
}> = ({ onNavigate }) => {
  return (
    <>
      <OthersTopIconBar activeView="privacy-policy" onNavigate={onNavigate} />
      <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-3xl mx-auto">
        <section className="rounded-3xl bg-gradient-to-r from-[#082936] via-[#061A24] to-[#080E1B] border border-cyan-400/35 p-5 sm:p-7">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">Privacy Policy</h2>
              <p className="text-sm text-cyan-100/80">
                How your study data and personal preferences are protected
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-cyan-300">Local-First Study Storage (Data Safety)</h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              Your chapter progress, bookmarks, uploaded classroom notes, PDFs, custom books, gift
              cards, and profile preferences remain stored strictly on your device via localStorage
              and IndexedDB. Gurukul Bhartea does not upload your personal study files to remote
              servers.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-cyan-300">Third-Party Embeds</h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              Embedded educational videos play via YouTube privacy-enhanced mode
              (youtube-nocookie.com) when opened by you. We do not sell your study analytics or
              quiz accuracy.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-cyan-300">Age 13+ Audience &amp; Data Deletion</h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              Gurukul Bhartea is designed for students aged 13 and above. You can erase all stored
              profile details, notes, PDFs, and study history anytime via Settings → Reset Local
              Study Data, or by clearing app storage. Public policy pages are also available at{' '}
              <a
                href="/privacy-policy.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-300 underline"
              >
                /privacy-policy.html
              </a>{' '}
              and{' '}
              <a
                href="/data-deletion.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-300 underline"
              >
                /data-deletion.html
              </a>
              .
            </p>
          </div>
        </section>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'settings' })}
            className="w-full rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-cyan-400/40 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-white">Manage Profile & Data Settings</div>
              <div className="text-xs text-slate-400 mt-0.5">
                Edit your stored name/email or reset local data anytime
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-cyan-300 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'terms-conditions' })}
            className="w-full rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-amber-400/40 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-white">Read Terms & Conditions</div>
              <div className="text-xs text-slate-400 mt-0.5">
                Review usage guidelines for drills, tests & store books
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
          </button>
        </div>
      </main>
    </>
  );
};

export const TermsConditionsView: React.FC<{
  onNavigate: (route: ActiveRoute) => void;
}> = ({ onNavigate }) => {
  return (
    <>
      <OthersTopIconBar activeView="terms-conditions" onNavigate={onNavigate} />
      <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-3xl mx-auto">
        <section className="rounded-3xl bg-gradient-to-r from-[#101F3F] via-[#0B142B] to-[#080E1B] border border-blue-400/35 p-5 sm:p-7">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-400 text-slate-950 flex items-center justify-center shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Terms & Conditions
              </h2>
              <p className="text-sm text-blue-100/80">
                Guidelines for using Gurukul Bhartea study tools
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-blue-300">Independent Educational Use</h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              All practice questions, PYQ references, CBT mock papers, and e-books are provided for
              personal IIT JEE preparation. Gurukul Bhartea is an independent learning app and is
              not affiliated with NTA, IITs, or any government body.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-blue-300">Virtual Study Coins &amp; Gift Vouchers</h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              Coins earned through drills, streaks, or the Coin Average Game (including Virtual ₹
              display mode: 100 Coins = Virtual ₹1) are 100% free virtual study credits with zero
              real-money value, no real-money payments, no cash withdrawals, and no gambling. Full
              terms are published at{' '}
              <a
                href="/terms-conditions.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-300 underline"
              >
                /terms-conditions.html
              </a>
              .
            </p>
          </div>
        </section>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'store' })}
            className="w-full rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-blue-400/40 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-white">Open Bhartea Book Store</div>
              <div className="text-xs text-slate-400 mt-0.5">
                Browse IIT JEE guides and motivational stories
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-blue-300 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'refunds-policy' })}
            className="w-full rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-rose-400/40 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-white">View Refunds Policy</div>
              <div className="text-xs text-slate-400 mt-0.5">
                See how book resell refunds & gift card credits work
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-rose-300 shrink-0" />
          </button>
        </div>
      </main>
    </>
  );
};

export const RefundsPolicyView: React.FC<{
  onNavigate: (route: ActiveRoute) => void;
}> = ({ onNavigate }) => {
  return (
    <>
      <OthersTopIconBar activeView="refunds-policy" onNavigate={onNavigate} />
      <main className="w-full px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-16 space-y-5 max-w-3xl mx-auto">
        <section className="rounded-3xl bg-gradient-to-r from-[#340D1B] via-[#210811] to-[#080E1B] border border-rose-400/35 p-5 sm:p-7">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-rose-400 text-slate-950 flex items-center justify-center shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">Refunds Policy</h2>
              <p className="text-sm text-rose-100/80">
                Digital Book Resell & Gift Card Credit Rules
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-[#0B0F1A] border border-white/10 p-5 space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-rose-300">No Real-Money Transactions</h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              Gurukul Bhartea does not process real-money purchases, subscriptions, or cash payouts.
              All store unlocks and Virtual ₹ balances use free in-app virtual study coins only.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-rose-300">50% Virtual Coin Refund on Books</h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              Any book unlocked with free virtual study coins in the Bhartea Book Store can be
              resold from its Book Detail screen for an instant 50% virtual coin refund back to
              your in-app balance.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-rose-300">Gift Card Redemptions</h3>
            <p className="text-sm text-slate-200 leading-relaxed">
              Once a free virtual gift card code is redeemed, its virtual coin value is immediately
              credited to your local study balance and cannot be reversed.
            </p>
          </div>
        </section>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'library' })}
            className="w-full rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-amber-400/40 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-white">Open Bhartea Library</div>
              <div className="text-xs text-slate-400 mt-0.5">
                View your unlocked books and reading shelf
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'gift-cards' })}
            className="w-full rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-emerald-400/40 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-white">Buy or Manage Gift Cards</div>
              <div className="text-xs text-slate-400 mt-0.5">
                Check active and redeemed gift cards
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-emerald-300 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ view: 'contact-us' })}
            className="w-full rounded-2xl bg-[#0B0F1A] hover:bg-[#11182C] border border-white/10 hover:border-rose-400/40 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-white">Contact Support</div>
              <div className="text-xs text-slate-400 mt-0.5">
                Need help with a coin transaction or voucher?
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-rose-300 shrink-0" />
          </button>
        </div>
      </main>
    </>
  );
};
