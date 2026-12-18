import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ImagePlus, Send, X } from 'lucide-react';
import { complaintsApi } from '../api/endpoints.js';
import { CAMPUS_ZONES, CATEGORIES } from '../utils/constants.js';

const maxUploadMb = Number.parseInt(import.meta.env.VITE_MAX_UPLOAD_MB || '5', 10) || 5;

export function NewComplaintPage() {
  const navigate = useNavigate();
  const [campusZone, setCampusZone] = useState(CAMPUS_ZONES[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdTicket, setCreatedTicket] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > maxUploadMb * 1024 * 1024) {
      setError(`Image must be ${maxUploadMb} MB or smaller.`);
      return;
    }
    setError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 5) {
      setError('Please provide a clear title (at least 5 characters).');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please describe the issue in detail (at least 10 characters).');
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('campusZone', campusZone);
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      if (category) {
        formData.append('category', category);
      }
      if (imageFile) {
        formData.append('attachments', imageFile);
      }

      const data = await complaintsApi.create(formData);
      setCreatedTicket(data.complaint);
    } catch (err) {
      setError(err.message || 'Unable to submit complaint. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdTicket) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Grievance Submitted</h1>
        <p className="text-sm text-slate-600">
          Your complaint has been securely persisted and queued for triage. Save your tracking ID:
        </p>
        <div className="inline-block px-4 py-2 rounded-lg bg-slate-100 border border-slate-200 font-mono text-base font-bold text-slate-900">
          {createdTicket.trackingCode}
        </div>
        <p className="text-xs text-slate-500">
          Current Status: <span className="font-semibold text-slate-800">{createdTicket.status}</span>
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/portal')}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            View My Complaints
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatedTicket(null);
              setTitle('');
              setDescription('');
              setCategory('');
              clearImage();
            }}
            className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold"
          >
            Submit Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link
          to="/portal"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to My Complaints
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Submit New Campus Grievance
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Provide location and issue details. ResolveAI assists administrators in routing your request faster.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5"
      >
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 text-xs font-medium rounded-lg px-3.5 py-2.5">
            {error}
          </div>
        )}

        {/* Step 1: Location */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="campusZone" className="block text-xs font-semibold text-slate-700 mb-1.5">
              1. Campus Zone / Building *
            </label>
            <select
              id="campusZone"
              value={campusZone}
              onChange={(e) => setCampusZone(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {CAMPUS_ZONES.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="category" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Category Hint (Optional)
            </label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">Let AI &amp; Admin classify</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Step 2: Issue Summary & Description */}
        <div>
          <label htmlFor="title" className="block text-xs font-semibold text-slate-700 mb-1.5">
            2. Issue Headline *
          </label>
          <input
            id="title"
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Exposed electrical wiring near Block C stairwell"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label htmlFor="description" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Detailed Description *
          </label>
          <textarea
            id="description"
            rows={4}
            required
            maxLength={5000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe exact floor/room, severity, and any safety impact..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {/* Step 3: Optional Evidence Upload */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            3. Photo Evidence (Optional, JPEG/PNG/WebP up to {maxUploadMb} MB)
          </label>

          {!previewUrl ? (
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-lg p-6 cursor-pointer bg-slate-50/50 transition">
              <ImagePlus className="w-6 h-6 text-slate-400 mb-1.5" aria-hidden="true" />
              <span className="text-xs font-medium text-slate-700">
                Click to attach an image
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          ) : (
            <div className="relative inline-block border border-slate-200 rounded-lg overflow-hidden">
              <img src={previewUrl} alt="Evidence preview" className="max-h-44 object-contain" />
              <button
                type="button"
                onClick={clearImage}
                aria-label="Remove image"
                className="absolute top-2 right-2 p-1 rounded-full bg-slate-900/75 text-white hover:bg-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </div>
  );
}
