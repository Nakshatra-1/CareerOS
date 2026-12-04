import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Upload,
  X,
} from 'lucide-react';
import { useCareer } from '../../context/CareerContext';
import { validateImportedCareerState } from '../../utils/careerUtils';

export function BackupModal({ isOpen, onClose }) {
  const {
    careerOSState,
    isDemoMode,
    hasSavedPersonalProfile,
    savedPersonalProfile,
    importPersonalState,
  } = useCareer();

  const fileInputRef = useRef(null);
  const [importError, setImportError] = useState('');
  const [pendingImport, setPendingImport] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setImportError('');
    setPendingImport(null);
    setStatusMessage('');

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleExport = () => {
    if (!careerOSState) return;
    const payload = {
      app: 'CareerOS',
      exportedAt: new Date().toISOString(),
      state: careerOSState,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `careeros-backup-${isDemoMode ? 'demo' : 'personal'}-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage('Backup JSON exported successfully.');
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    setStatusMessage('');
    setPendingImport(null);

    if (file.size > 2 * 1024 * 1024) {
      setImportError('Backup file is too large (max 2 MB).');
      e.target.value = '';
      return;
    }

    try {
      const text = await file.text();
      const result = validateImportedCareerState(text);
      if (!result.valid) {
        setImportError(result.error);
      } else {
        setPendingImport(result);
      }
    } catch {
      setImportError('Unable to read the selected file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport?.state) return;
    importPersonalState(pendingImport.state);
    setPendingImport(null);
    setStatusMessage('Backup restored to your Personal Profile.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs print:hidden"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#F1E5D5]/15 bg-[#221A15] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#F1E5D5]/10 pb-4">
          <div>
            <h2 id="backup-modal-title" className="text-lg font-bold text-[#F1E5D5]">
              Export &amp; Import CareerOS Data
            </h2>
            <p className="mt-1 text-xs text-[#B6A695]">
              Back up your local browser workspace as JSON or restore a saved backup into
              your Personal Profile.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close backup dialog"
            className="rounded-lg p-1.5 text-[#B6A695] transition hover:bg-[#30231C] hover:text-[#F1E5D5]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {statusMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-[#7CA978]/35 bg-[#2A3A28]/75 px-3.5 py-2.5 text-xs font-medium text-[#9CC997]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {careerOSState && (
            <section className="rounded-xl border border-[#F1E5D5]/10 bg-[#171411] p-4">
              <h3 className="text-sm font-bold text-[#F1E5D5]">Export Current Data</h3>
              <p className="mt-1 text-xs text-[#B6A695]">
                Downloads your current {isDemoMode ? 'Demo' : 'Personal'} profile,
                roadmap, projects, opportunities, applications, and resume drafts.
              </p>
              <button
                type="button"
                onClick={handleExport}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#B85C38] px-4 py-2 text-xs font-semibold text-[#FFF8F0] transition hover:bg-[#C96A44]"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON Backup
              </button>
            </section>
          )}

          <section className="rounded-xl border border-[#F1E5D5]/10 bg-[#171411] p-4">
            <h3 className="text-sm font-bold text-[#F1E5D5]">Import Backup JSON</h3>
            <p className="mt-1 text-xs text-[#B6A695]">
              Restores a validated CareerOS JSON file into your Personal Profile.
            </p>

            <div className="mt-3">
              <label htmlFor="careeros-import-file" className="sr-only">
                Choose CareerOS JSON backup file
              </label>
              <input
                ref={fileInputRef}
                id="careeros-import-file"
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F1E5D5]/15 bg-[#30231C] px-4 py-2 text-xs font-semibold text-[#F1E5D5] transition hover:border-[#D99A52]/40"
              >
                <Upload className="h-3.5 w-3.5 text-[#D99A52]" />
                Select JSON File
              </button>
            </div>

            {importError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-[#D96B52]/40 bg-[#3A1F1A] px-3.5 py-2.5 text-xs text-[#F1A391]"
              >
                {importError}
              </div>
            )}

            {pendingImport && (
              <div className="mt-4 space-y-3 rounded-xl border border-[#D99A52]/35 bg-[#3B2916]/75 p-4 text-xs text-[#F1E5D5]">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D99A52]" />
                  <div>
                    <p className="font-bold text-[#D99A52]">
                      Confirm Profile Overwrite
                    </p>
                    <p className="mt-1 text-[#EEDCC5]">
                      {hasSavedPersonalProfile
                        ? `This will overwrite your existing Personal Profile (${savedPersonalProfile?.name}) with the imported backup:`
                        : 'This will save the imported backup as your Personal Profile:'}
                    </p>
                    <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[#F1E5D5]">
                      <li>Student: {pendingImport.summary.name}</li>
                      <li>Projects: {pendingImport.summary.projects}</li>
                      <li>
                        Custom Opportunities: {pendingImport.summary.customOpportunities}
                      </li>
                      <li>Job Listings: {pendingImport.summary.jobs}</li>
                    </ul>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingImport(null)}
                    className="rounded-xl border border-[#F1E5D5]/15 bg-[#171411] px-3 py-1.5 text-xs font-semibold text-[#B6A695] hover:text-[#F1E5D5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    className="rounded-xl bg-[#B85C38] px-3.5 py-1.5 text-xs font-semibold text-[#FFF8F0] hover:bg-[#C96A44]"
                  >
                    Confirm &amp; Restore
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
