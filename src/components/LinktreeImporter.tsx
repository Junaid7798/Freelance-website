'use client';

import { useState } from 'react';
import type { JSX } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { LinkSimple } from '@phosphor-icons/react/dist/csr/LinkSimple';
import { SpinnerGap } from '@phosphor-icons/react/dist/csr/SpinnerGap';
import type { CreatorProfile } from '@/lib/types';
import { normalizeLinktreeHandle } from '@/lib/linktreeInput';
import { useLinktreeImport } from './importer/useLinktreeImport';
import { SAMPLE_PROFILES } from './importer/sampleProfiles';
import './importer/importer.css';

interface LinktreeImporterProps {
  initialInput?: string;
  onProfileImported?: (profile: CreatorProfile) => void;
}

export function LinktreeImporter({ initialInput, onProfileImported }: LinktreeImporterProps): JSX.Element {
  const router = useRouter();
  const [inputUrl, setInputUrl] = useState<string>(() => normalizeLinktreeHandle(initialInput) || '');
  const { loading, error, claimedProfile, sample, importProfile, trySample } = useLinktreeImport(onProfileImported);

  return (
    <div className="linktree-importer">
      <div className="importer-form-shell">
        <form onSubmit={(event) => {
          event.preventDefault();
          void importProfile(inputUrl);
        }} className="importer-form">
          <div className="importer-input">
            <LinkSimple size={18} aria-hidden="true" />
            <input aria-label="Linktree URL or handle" type="text"
              placeholder="Paste linktr.ee/username or handle" value={inputUrl}
              onChange={(event) => setInputUrl(event.target.value)} disabled={loading}
              aria-invalid={Boolean(error)} aria-describedby={error ? 'import-error' : undefined}
              className="importer-url" />
          </div>
          <button type="submit" disabled={loading || !inputUrl.trim()}
            className="importer-primary">
            {loading ? <SpinnerGap size={15} className="animate-spin" /> : <ArrowRight size={14} weight="bold" />}
            <span>{loading ? 'Importing…' : 'Import Linktree'}</span>
          </button>
        </form>
      </div>
      {loading && <p role="status" className="importer-status">Reading the Linktree profile and its links…</p>}
      {error && <p id="import-error" role="alert" className="importer-error">{error}</p>}
      <div className="importer-samples">
        <span>Try a sample:</span>
        {SAMPLE_PROFILES.map((profile) => (
          <button key={profile.key} type="button" onClick={() => trySample(profile.key)} disabled={loading}
            className="importer-sample">
            {profile.label}
          </button>
        ))}
      </div>
      {claimedProfile && (
        <div role="status" className="importer-success">
          <div className="importer-success-copy">
            <CheckCircle size={20} weight="fill" aria-hidden="true" />
            <div>
              <h4>{sample ? 'Sample draft created' : `Imported @${claimedProfile.username}`}</h4>
              <p>Saved in this browser. Customize, then publish in Studio.</p>
            </div>
          </div>
          <button type="button" onClick={() => router.push(`/studio?handle=${encodeURIComponent(claimedProfile.username)}`)}
            className="importer-primary">
            Customize
          </button>
        </div>
      )}
    </div>
  );
}
