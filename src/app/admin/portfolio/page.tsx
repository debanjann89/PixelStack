'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  FolderOpen,
  Edit2,
  Trash2,
  Image as ImageIcon,
  Globe,
  Loader2,
  ChevronDown,
  ChevronRight,
  X,
  CheckCircle2,
  AlertCircle,
  Upload,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import {
  getPortfolioItems,
  addPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
  fetchWebsiteMetadata
} from '@/app/actions';
import DeleteConfirmModal from '@/components/DeleteConfirmModal';

const CATEGORIES = [
  'Businesses',
  'Restaurants',
  'Law Firms',
  'Dental Clinics',
  'Hotels',
  'Other'
];

const GRADIENTS = [
  { name: 'Amber Glow', value: 'from-amber-600/10 to-orange-700/20' },
  { name: 'Emerald Teal', value: 'from-emerald-600/10 to-teal-800/20' },
  { name: 'Mint Forest', value: 'from-emerald-500/10 to-teal-700/20' },
  { name: 'Primary Glow', value: 'from-primary/10 to-secondary/20' },
  { name: 'Teal Emerald', value: 'from-teal-600/10 to-emerald-800/20' },
  { name: 'Slate Neutrals', value: 'from-slate-700/10 to-slate-800/20' }
];

export default function AdminPortfolioPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showOptional, setShowOptional] = useState(false);

  // Auto-fill from URL states
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [fetchStatus, setFetchStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [imageSourceBadge, setImageSourceBadge] = useState<'fetched' | 'uploaded' | null>(null);

  // Form Fields
  const [projectUrl, setProjectUrl] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Businesses');
  const [customCategory, setCustomCategory] = useState('');
  const [overview, setOverview] = useState('');
  const [description, setDescription] = useState('');
  const [techTags, setTechTags] = useState<string[]>([]);
  const [techInput, setTechInput] = useState('');
  const [goalsText, setGoalsText] = useState('');
  const [resultsText, setResultsText] = useState('');
  const [duration, setDuration] = useState('');
  const [bgGradient, setBgGradient] = useState(GRADIENTS[3].value);
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  // Delete modal
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: '', title: '', isLoading: false });

  const triggerToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    const data = await getPortfolioItems();
    setItems(data);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    // Auto-open Add modal if redirected from Overview "Add Project" CTA
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('add') === 'true') {
      handleOpenAdd();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () => {
    setEditingItem(null);
    setProjectUrl('');
    setTitle('');
    setCategory('Businesses');
    setCustomCategory('');
    setOverview('');
    setDescription('');
    setTechTags([]);
    setTechInput('');
    setGoalsText('');
    setResultsText('');
    setDuration('');
    setBgGradient(GRADIENTS[3].value);
    setImageUrl('');
    setVideoUrl('');
    setImages([]);
    setFetchStatus(null);
    setImageSourceBadge(null);
    setShowOptional(false);
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: any) => {
    setEditingItem(item);
    setProjectUrl(item.project_url || '');
    setTitle(item.title || '');
    const isPreset = CATEGORIES.includes(item.category);
    setCategory(isPreset ? item.category : 'Other');
    setCustomCategory(isPreset ? '' : item.category || '');
    setOverview(item.overview || '');
    setDescription(item.description || '');
    setTechTags(Array.isArray(item.tech) ? item.tech : []);
    setTechInput('');
    setGoalsText((item.goals || []).join('\n'));
    setResultsText((item.results || []).join('\n'));
    setDuration(item.duration || '');
    setBgGradient(item.bg_gradient || GRADIENTS[3].value);
    setImageUrl(item.image_url || '');
    setVideoUrl(item.video_url || '');
    const existingImages: string[] = Array.isArray(item.images) && item.images.length > 0
      ? item.images
      : item.image_url
        ? [item.image_url]
        : [];
    setImages(existingImages);
    setFetchStatus(null);
    setImageSourceBadge(null);
    setShowOptional(Boolean(item.duration || item.video_url || (item.goals || []).length || (item.results || []).length));
    setIsModalOpen(true);
  };

  // Auto-fill from live website URL & save fetched image to Hostinger local storage
  const handleFetchFromUrl = async () => {
    if (!projectUrl.trim()) {
      setFetchStatus({ type: 'error', message: 'Please paste a website URL first.' });
      return;
    }

    setIsFetchingUrl(true);
    setFetchStatus(null);

    try {
      const res = await fetchWebsiteMetadata(projectUrl);

      if (res.data) {
        if (res.data.projectUrl) setProjectUrl(res.data.projectUrl);
        if (res.data.title) setTitle(res.data.title);
        if (res.data.category) {
          if (CATEGORIES.includes(res.data.category)) {
            setCategory(res.data.category);
            setCustomCategory('');
          } else {
            setCategory('Other');
            setCustomCategory(res.data.category);
          }
        }
        if (res.data.overview) setOverview(res.data.overview);
        if (res.data.description) setDescription(res.data.description);
        if (res.data.tech && res.data.tech.length > 0) {
          setTechTags(res.data.tech);
        }
        if (res.data.imageUrl) {
          setImageUrl(res.data.imageUrl);
          setImages((prev) => [res.data!.imageUrl, ...prev.filter((u) => u !== res.data!.imageUrl)]);
          setImageSourceBadge('fetched');
        }
      }

      setFetchStatus({
        type: res.success ? 'success' : 'error',
        message: res.message,
      });
    } catch {
      setFetchStatus({
        type: 'error',
        message: 'Could not connect to fetch website details. Please enter them manually.',
      });
    } finally {
      setIsFetchingUrl(false);
    }
  };

  // Upload images directly to Hostinger local storage via API route
  const handleLocalUpload = async (e: React.ChangeEvent<HTMLInputElement>, replaceFirst = false) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => formData.append('files', file));

      const res = await fetch('/api/uploads/portfolio', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Upload failed.');
      }

      const uploadedUrls: string[] = json.urls || [];
      if (uploadedUrls.length > 0) {
        if (replaceFirst) {
          setImages((prev) => [uploadedUrls[0], ...prev.slice(1)]);
          setImageUrl(uploadedUrls[0]);
        } else {
          setImages((prev) => [...prev, ...uploadedUrls]);
          if (!imageUrl) setImageUrl(uploadedUrls[0]);
        }
        setImageSourceBadge('uploaded');
        triggerToast(`Saved ${uploadedUrls.length} image${uploadedUrls.length > 1 ? 's' : ''} to local server storage.`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to upload image.';
      triggerToast(msg, 'error');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleAddTechTag = (e?: React.KeyboardEvent | React.MouseEvent) => {
    if (e && 'key' in e && e.key !== 'Enter' && e.key !== ',') return;
    if (e) e.preventDefault();
    const cleaned = techInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t && !techTags.includes(t));
    if (cleaned.length > 0) {
      setTechTags((prev) => [...prev, ...cleaned]);
    }
    setTechInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalCategory = category === 'Other' ? customCategory.trim() || 'Other' : category;

    if (!title.trim() || !finalCategory) {
      triggerToast('Project title and category are required.', 'error');
      return;
    }

    // Flush any pending typed tech tag
    const pendingTags = techInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t && !techTags.includes(t));
    const finalTech = [...techTags, ...pendingTags];

    const primaryImage = images.length > 0 ? images[0] : imageUrl.trim();

    const payload = {
      title: title.trim(),
      category: finalCategory,
      overview: overview.trim(),
      description: description.trim(),
      tech: finalTech,
      goals: goalsText.split('\n').map((g) => g.trim()).filter(Boolean),
      results: resultsText.split('\n').map((r) => r.trim()).filter(Boolean),
      duration: duration.trim(),
      bg_gradient: bgGradient,
      image_url: primaryImage,
      video_url: videoUrl.trim(),
      images,
      project_url: projectUrl.trim()
    };

    setIsSaving(true);
    try {
      if (editingItem) {
        const res = await updatePortfolioItem(editingItem.id, payload);
        if (res.success) {
          triggerToast('Project updated.');
          setIsModalOpen(false);
          loadData();
        } else {
          triggerToast(res.message || 'Failed to update project.', 'error');
        }
      } else {
        const res = await addPortfolioItem(payload);
        if (res.success) {
          triggerToast('Project added to portfolio.');
          setIsModalOpen(false);
          loadData();
        } else {
          triggerToast(res.message || 'Failed to create project.', 'error');
        }
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenDelete = (item: any) => {
    setDeleteModal({
      isOpen: true,
      id: item.id,
      title: `Delete "${item.title}"?`,
      isLoading: false
    });
  };

  const handleDeleteConfirm = async () => {
    setDeleteModal((prev) => ({ ...prev, isLoading: true }));
    const res = await deletePortfolioItem(deleteModal.id);
    if (res.success) {
      triggerToast('Project deleted.');
      setDeleteModal({ isOpen: false, id: '', title: '', isLoading: false });
      loadData();
    } else {
      triggerToast(res.message || 'Failed to delete project.', 'error');
      setDeleteModal((prev) => ({ ...prev, isLoading: false }));
    }
  };

  const filteredItems = items.filter(
    (item) =>
      (item.title || '').toLowerCase().includes(search.toLowerCase()) ||
      (item.category || '').toLowerCase().includes(search.toLowerCase()) ||
      (item.tech || []).some((t: string) => t.toLowerCase().includes(search.toLowerCase()))
  );

  const primaryPreview = images[0] || imageUrl;

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className={`fixed top-5 right-5 z-[60] px-4 py-3 rounded-xl border shadow-lg flex items-center gap-2.5 text-sm font-medium ${
              toast.type === 'error'
                ? 'admin-badge-red'
                : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text)]'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[var(--admin-accent)] shrink-0" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--admin-text)] tracking-tight">Portfolio</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-0.5">
            Manage showcase projects displayed on your public website.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-medium text-sm transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Add Project
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--admin-text-muted)]" />
        <input
          type="text"
          placeholder="Search projects by title, category, or tech..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-sm text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-[var(--admin-accent)]"
        />
      </div>

      {/* Portfolio Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-[var(--admin-text-muted)] text-sm gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--admin-accent)]" />
          <span>Loading portfolio projects...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl py-16 px-6 text-center">
          <FolderOpen className="h-9 w-9 text-[var(--admin-text-muted)] mx-auto mb-3" />
          <h3 className="text-base font-semibold text-[var(--admin-text)]">No projects found</h3>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1 mb-5 max-w-sm mx-auto">
            {search
              ? 'No projects matched your search.'
              : 'Paste a live website link to auto-fill and create your first showcase project.'}
          </p>
          {!search && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-medium text-sm cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Project
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] rounded-xl overflow-hidden flex flex-col transition-colors shadow-xs"
            >
              <div className="aspect-[16/10] bg-[var(--admin-surface-muted)] border-b border-[var(--admin-border)] relative overflow-hidden">
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[var(--admin-text-muted)] gap-1.5">
                    <ImageIcon className="h-6 w-6 opacity-60" />
                    <span className="text-xs font-medium">{item.category}</span>
                  </div>
                )}
                {item.project_url && (
                  <a
                    href={item.project_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open live website"
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-[var(--admin-surface)]/95 border border-[var(--admin-border)] text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] shadow-sm"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <span className="inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]">
                    {item.category}
                  </span>
                  <h3 className="text-base font-semibold text-[var(--admin-text)] mt-2 truncate">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--admin-text-secondary)] mt-1 line-clamp-2 leading-relaxed">
                    {item.overview || item.description || 'No description provided.'}
                  </p>

                  {item.tech && item.tech.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {item.tech.slice(0, 3).map((t: string) => (
                        <span
                          key={t}
                          className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--admin-surface-muted)] text-[var(--admin-text-secondary)]"
                        >
                          {t}
                        </span>
                      ))}
                      {item.tech.length > 3 && (
                        <span className="text-[11px] text-[var(--admin-text-muted)] px-1 py-0.5">
                          +{item.tech.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 mt-4 pt-3 border-t border-[var(--admin-border)]">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-muted)] text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] text-xs font-medium cursor-pointer transition-colors"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenDelete(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border admin-danger-btn text-xs font-medium cursor-pointer transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        title={deleteModal.title}
        description="This project will be permanently removed from your public portfolio showcase."
        onClose={() => setDeleteModal({ isOpen: false, id: '', title: '', isLoading: false })}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteModal.isLoading}
      />

      {/* Add / Edit Project Modal (Clean 2-Column with URL Auto-Fill) */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setIsModalOpen(false)}
              className="fixed inset-0 admin-backdrop"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.15 }}
              className="relative w-full max-w-4xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl shadow-2xl z-10 max-h-[90vh] flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-[var(--admin-border)] flex items-start justify-between gap-4 shrink-0">
                <div>
                  <h2 className="text-lg font-bold text-[var(--admin-text)]">
                    {editingItem ? 'Edit Project' : 'Add Project'}
                  </h2>
                  <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                    Paste a live website link to auto-fill project details, or enter manually.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Close modal"
                  className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-muted)] cursor-pointer transition-colors"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form id="portfolio-project-form" onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5 flex-1">
                {/* Auto-Fill From Website URL Box */}
                <div className="rounded-xl border border-[var(--admin-accent-border)] bg-[var(--admin-accent-soft)] p-4">
                  <label
                    htmlFor="website-url-input"
                    className="block text-xs font-semibold text-[var(--admin-accent-text)] mb-2"
                  >
                    Auto-fill from Website URL
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--admin-text-muted)]" />
                      <input
                        id="website-url-input"
                        type="text"
                        placeholder="https://example.com"
                        value={projectUrl}
                        onChange={(e) => setProjectUrl(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleFetchFromUrl();
                          }
                        }}
                        className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-sm text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-[var(--admin-accent)]"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={isFetchingUrl}
                      onClick={handleFetchFromUrl}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white font-semibold text-sm shrink-0 cursor-pointer transition-colors"
                    >
                      {isFetchingUrl ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Fetching...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" /> Fetch Details
                        </>
                      )}
                    </button>
                  </div>

                  {fetchStatus && (
                    <p
                      className={`text-xs font-medium mt-2.5 flex items-center gap-1.5 ${
                        fetchStatus.type === 'success'
                          ? 'text-[var(--admin-accent-text)]'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {fetchStatus.type === 'success' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{fetchStatus.message}</span>
                    </p>
                  )}
                </div>

                {/* 2-Column Main Form */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Column — Core Details */}
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                        Project Title *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. The Riviera Bistro"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-sm text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-[var(--admin-accent)]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                          Category *
                        </label>
                        <div className="relative">
                          <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full appearance-none px-3 py-2 pr-8 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-sm text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-[var(--admin-accent)] cursor-pointer"
                          >
                            {CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat === 'Other' ? 'Other / Custom' : cat}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--admin-text-muted)] pointer-events-none" />
                        </div>
                      </div>

                      {category === 'Other' && (
                        <div>
                          <label className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                            Custom Category
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. E-Commerce"
                            value={customCategory}
                            onChange={(e) => setCustomCategory(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-sm text-[var(--admin-text)] focus:outline-none focus:border-[var(--admin-accent)]"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                        One-line Overview
                      </label>
                      <input
                        type="text"
                        placeholder="Short hook shown on the portfolio card"
                        value={overview}
                        onChange={(e) => setOverview(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-sm text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-[var(--admin-accent)]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                        Detailed Description
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Describe what you built, the client challenge, and key highlights..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-sm text-[var(--admin-text)] focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-[var(--admin-accent)] resize-y"
                      />
                    </div>

                    {/* Interactive Tech Tags */}
                    <div>
                      <label className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                        Tech Stack
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-[var(--admin-accent)]">
                        {techTags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--admin-surface-muted)] text-[var(--admin-text)] text-xs font-medium"
                          >
                            {tag}
                            <button
                              type="button"
                              onClick={() => setTechTags((prev) => prev.filter((t) => t !== tag))}
                              aria-label={`Remove ${tag}`}
                              className="text-[var(--admin-text-muted)] hover:text-red-500 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                        <input
                          type="text"
                          value={techInput}
                          onChange={(e) => setTechInput(e.target.value)}
                          onKeyDown={handleAddTechTag}
                          onBlur={() => handleAddTechTag()}
                          placeholder={techTags.length === 0 ? 'Add tag (Enter or comma)...' : '+ Add tag'}
                          className="flex-1 min-w-[110px] px-1.5 py-1 text-xs bg-transparent border-none focus:outline-none text-[var(--admin-text)]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Column — Local Storage Preview & Optional Section */}
                  <div className="lg:col-span-5 space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-[var(--admin-text-secondary)] mb-1.5">
                        Project Preview (Saved to Hostinger)
                      </label>

                      <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] overflow-hidden">
                        {primaryPreview ? (
                          <div className="relative aspect-[16/10] bg-[var(--admin-surface)]">
                            <img
                              src={primaryPreview}
                              alt="Project preview"
                              className="w-full h-full object-cover object-top"
                            />
                            {imageSourceBadge && (
                              <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[var(--admin-surface)]/95 border border-[var(--admin-accent-border)] text-[11px] font-medium text-[var(--admin-accent-text)] shadow-sm">
                                {imageSourceBadge === 'fetched' ? 'Saved from site' : 'Saved locally'}
                              </span>
                            )}
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center aspect-[16/10] p-5 text-center cursor-pointer hover:bg-[var(--admin-border)]/40 transition-colors">
                            <input
                              type="file"
                              multiple
                              accept="image/*"
                              onChange={(e) => handleLocalUpload(e, false)}
                              className="hidden"
                              disabled={isUploading}
                            />
                            {isUploading ? (
                              <>
                                <Loader2 className="h-6 w-6 animate-spin text-[var(--admin-accent)] mb-2" />
                                <span className="text-xs font-medium text-[var(--admin-text-secondary)]">
                                  Saving to server...
                                </span>
                              </>
                            ) : (
                              <>
                                <Upload className="h-6 w-6 text-[var(--admin-text-muted)] mb-2" />
                                <span className="text-xs font-semibold text-[var(--admin-text)]">
                                  Upload screenshot
                                </span>
                                <span className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                                  JPG, PNG, WebP (max 5 MB)
                                </span>
                              </>
                            )}
                          </label>
                        )}

                        {primaryPreview && (
                          <div className="p-2.5 bg-[var(--admin-surface)] border-t border-[var(--admin-border)] flex items-center gap-2">
                            <input
                              ref={replaceInputRef}
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleLocalUpload(e, true)}
                              className="hidden"
                              disabled={isUploading}
                            />
                            <button
                              type="button"
                              disabled={isUploading}
                              onClick={() => replaceInputRef.current?.click()}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-muted)] text-xs font-medium text-[var(--admin-text-secondary)] cursor-pointer"
                            >
                              <Upload className="h-3.5 w-3.5" /> Replace
                            </button>
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-muted)] text-xs font-medium text-[var(--admin-text-secondary)] cursor-pointer">
                              <input
                                type="file"
                                multiple
                                accept="image/*"
                                onChange={(e) => handleLocalUpload(e, false)}
                                className="hidden"
                                disabled={isUploading}
                              />
                              <Plus className="h-3.5 w-3.5" /> Upload More
                            </label>
                          </div>
                        )}
                      </div>

                      {/* Additional Gallery Thumbnails */}
                      {images.length > 1 && (
                        <div className="grid grid-cols-4 gap-2 mt-2.5">
                          {images.map((url, idx) => (
                            <div
                              key={`${url}-${idx}`}
                              className="relative aspect-[16/10] rounded-lg overflow-hidden border border-[var(--admin-border)] group"
                            >
                              <img src={url} alt={`Asset ${idx + 1}`} className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                                aria-label="Remove image"
                                className="absolute top-1 right-1 p-0.5 rounded bg-black/75 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                              {idx === 0 && (
                                <span className="absolute bottom-0.5 left-0.5 px-1 py-0.25 rounded bg-black/75 text-white text-[9px]">
                                  Cover
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Collapsible Optional Details */}
                    <div className="rounded-xl border border-[var(--admin-border)] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setShowOptional((prev) => !prev)}
                        className="w-full px-4 py-3 bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-muted)] flex items-center justify-between text-left text-xs font-semibold text-[var(--admin-text)] cursor-pointer transition-colors"
                      >
                        <span>Optional Details (Duration, Video, Goals & Results)</span>
                        {showOptional ? (
                          <ChevronDown className="h-4 w-4 text-[var(--admin-text-muted)] shrink-0" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-[var(--admin-text-muted)] shrink-0" />
                        )}
                      </button>

                      {showOptional && (
                        <div className="p-4 border-t border-[var(--admin-border)] space-y-3 bg-[var(--admin-surface-muted)]/40">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-medium text-[var(--admin-text-secondary)] mb-1">
                                Duration
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. 2 Weeks"
                                value={duration}
                                onChange={(e) => setDuration(e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-xs text-[var(--admin-text)]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-[var(--admin-text-secondary)] mb-1">
                                Card Gradient Fallback
                              </label>
                              <select
                                value={bgGradient}
                                onChange={(e) => setBgGradient(e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-xs text-[var(--admin-text)]"
                              >
                                {GRADIENTS.map((grad) => (
                                  <option key={grad.value} value={grad.value}>
                                    {grad.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-[var(--admin-text-secondary)] mb-1">
                              Video Demo URL
                            </label>
                            <input
                              type="url"
                              placeholder="https://youtube.com/watch?v=..."
                              value={videoUrl}
                              onChange={(e) => setVideoUrl(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-xs text-[var(--admin-text)]"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-[var(--admin-text-secondary)] mb-1">
                              Project Goals (one per line)
                            </label>
                            <textarea
                              rows={2}
                              placeholder="Increase direct bookings&#10;Improve mobile speed"
                              value={goalsText}
                              onChange={(e) => setGoalsText(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-xs text-[var(--admin-text)]"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-[var(--admin-text-secondary)] mb-1">
                              Outcomes / Results (one per line)
                            </label>
                            <textarea
                              rows={2}
                              placeholder="+135% online bookings&#10;Sub-500ms load time"
                              value={resultsText}
                              onChange={(e) => setResultsText(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] text-xs text-[var(--admin-text)]"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </form>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-4 shrink-0">
                <span className="text-xs text-[var(--admin-text-muted)] hidden sm:inline">
                  Fields can be edited anytime before saving.
                </span>
                <div className="flex items-center gap-2.5 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-muted)] text-[var(--admin-text-secondary)] text-sm font-medium cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    form="portfolio-project-form"
                    disabled={isSaving || isUploading}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer transition-colors"
                  >
                    {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editingItem ? 'Save Changes' : 'Save Project'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
