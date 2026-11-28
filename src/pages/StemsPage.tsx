// src/pages/StemsPage.tsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAudioEngineContext } from '../contexts/AudioEngineContext';
import { useIsMobile } from '../hooks/useIsMobile';
import { isProduction, LOCAL_SERVER_MESSAGE } from '../utils/env';
import { separateVocalsWithProgress, checkDemucsHealth } from '../audio/demucsClient';
import { audioBufferToWav } from '../audio/wavEncoder';
import { UploadProgress } from '../components/UploadProgress';
import { StemPlayer } from '../components/StemPlayer';
import { ExportWav } from '../components/ExportWav';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export const StemsPage: React.FC = () => {
  const isMobile = useIsMobile(768);
  const { t } = useTranslation();
  const engine = useAudioEngineContext();
  const { user } = useAuth();

  const [isSeparating, setIsSeparating] = useState(false);
  const [stems, setStems] = useState<{ vocals: string; noVocals: string } | null>(null);
  const [sharedStems, setSharedStems] = useState<any[]>([]);
  const [demucsOnline, setDemucsOnline] = useState<boolean | null>(null);
  const [uploadProgress, setUploadProgress] = useState({
    visible: false,
    percent: 0,
    loaded: 0,
    total: 0,
    stage: 'upload' as 'upload' | 'processing',
  });

  useEffect(() => {
    checkDemucsHealth().then(setDemucsOnline);
  }, []);

  // ✅ PARTAGE CLOUD
  const fetchSharedStems = async () => {
    const { data } = await supabase.from('shared_stems').select('*').eq('is_public', true).order('use_count', { ascending: false }).limit(20);
    if (data) setSharedStems(data);
  };

  useEffect(() => { fetchSharedStems(); }, []);

  const shareStems = async () => {
    if (!stems) { alert('Sépare d\'abord un morceau.'); return; }
    if (!user) { alert('Connecte-toi pour partager.'); return; }
    const name = window.prompt('Titre de la séparation :', (engine.fileName || 'Ma séparation').replace(/\.[^/.]+$/, ''));
    if (!name || !name.trim()) return;
    const share = window.confirm('Partager avec la communauté ?\n\nOK = public\nAnnuler = privé');
    const vocalsBlob = await fetch(stems.vocals).then(r => r.blob());
    const instrBlob = await fetch(stems.noVocals).then(r => r.blob());
    const base = `stems/${user.id}/${Date.now()}`;
    const vPath = `${base}_vocals.wav`;
    const iPath = `${base}_instrumental.wav`;
    const { error: vErr } = await supabase.storage.from('audio').upload(vPath, vocalsBlob, { contentType: 'audio/wav' });
    const { error: iErr } = await supabase.storage.from('audio').upload(iPath, instrBlob, { contentType: 'audio/wav' });
    if (vErr || iErr) { alert('Erreur upload : ' + ((vErr || iErr) as any).message); return; }
    const { error } = await supabase.from('shared_stems').insert({
      user_id: user.id, title: name.trim(), vocals_path: vPath, instrumental_path: iPath, is_public: share,
    });
    if (!error) { alert('Séparation partagée !'); fetchSharedStems(); }
    else { alert('Erreur : ' + error.message); }
  };

  const handleSeparate = async () => {
    if (!engine.audioBuffer) {
      alert(t('stems.load_first'));
      return;
    }
    setIsSeparating(true);
    setUploadProgress({ visible: true, percent: 0, loaded: 0, total: 0, stage: 'upload' });

    try {
      const wav = audioBufferToWav(engine.audioBuffer);
      const file = new File([wav], 'input.wav', { type: 'audio/wav' });
      const res = await separateVocalsWithProgress(file, (percent, loaded, total) => {
        setUploadProgress({
          visible: true,
          percent,
          loaded,
          total,
          stage: percent >= 100 ? 'processing' : 'upload',
        });
      });
      setStems({ vocals: res.vocalsUrl, noVocals: res.noVocalsUrl });
      setTimeout(() => setUploadProgress((p) => ({ ...p, visible: false })), 800);
    } catch (e) {
      console.error('Erreur séparation:', e);
      setUploadProgress((p) => ({ ...p, visible: false }));
      alert(t('stems.error'));
    } finally {
      setIsSeparating(false);
    }
  };

  const handleDownload = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fade-in"
      style={{
        padding: isMobile ? 12 : 20,
        display: 'grid',
        gap: isMobile ? 14 : 20,
      }}
    >
      {/* HEADER */}
      <div>
        <h2 style={{ fontSize: isMobile ? 16 : 20, fontWeight: 700, margin: 0, marginBottom: 8 }}>
          🎤 <span style={{ color: '#b0b0b0' }}>{t('stems.title')}</span>
        </h2>
        <p style={{ color: '#888', fontSize: 11, margin: 0 }}>
          {t('stems.subtitle')}
        </p>
      </div>

      {/* STATUT SERVEUR */}
      <div
        className="panel"
        style={{
          padding: 16,
          borderColor:
            demucsOnline === true
              ? 'rgba(176, 176, 176, 0.3)'
              : demucsOnline === false
              ? 'rgba(176, 176, 176, 0.3)'
              : 'var(--border)',
          background:
            demucsOnline === true
              ? 'linear-gradient(135deg, rgba(176, 176, 176, 0.03), transparent)'
              : undefined,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background:
                  demucsOnline === true ? '#b0b0b0' : demucsOnline === false ? '#b0b0b0' : '#666',
                boxShadow: demucsOnline === true ? '0 0 10px #b0b0b0' : 'none',
              }}
            />
            <div>
              <div className="label-uppercase" style={{ fontSize: 10, color: '#666', marginBottom: 2 }}>
                SERVEUR DEMUCS
              </div>
              <div
                className="mono"
                style={{
                  fontSize: 12,
                  color:
                    demucsOnline === true ? '#b0b0b0' : demucsOnline === false ? '#b0b0b0' : '#888',
                  fontWeight: 600,
                }}
              >
                {demucsOnline === null
                  ? 'VÉRIFICATION...'
                  : demucsOnline
                  ? 'ONLINE · localhost:8000'
                  : 'OFFLINE'}
              </div>
            </div>
          </div>

                    {demucsOnline === false && (
            <div
              style={{
                fontSize: 10,
                color: '#888',
                padding: '8px 12px',
                background: 'var(--bg-1)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                fontFamily: 'var(--font-mono)',
                maxWidth: '100%',
              }}
            >
              {isProduction() ? (
                <>
                  <div style={{ color: '#b0b0b0', marginBottom: 6, fontSize: 11 }}>
                    ⚠️ Serveur local requis
                  </div>
                  <div style={{ color: '#888', fontSize: 10, lineHeight: 1.5 }}>
                    {LOCAL_SERVER_MESSAGE}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ color: '#b0b0b0', marginBottom: 4 }}>⚠️ Lance le serveur Python :</div>
                  <div>cd C:\Users\NATO\demucs-server</div>
                  <div>.\venv\Scripts\Activate.ps1</div>
                  <div>uvicorn server:app --reload --port 8000</div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ÉTAT VIDE */}
      {!engine.audioBuffer && (
        <div
          className="panel"
          style={{
            padding: isMobile ? 24 : 32,
            textAlign: 'center',
            borderStyle: 'dashed',
            borderColor: 'rgba(176, 176, 176, 0.3)',
          }}
        >
          <div style={{ fontSize: isMobile ? 40 : 48, marginBottom: 12 }}>🎤</div>
          <div style={{ fontSize: 14, color: '#fff', marginBottom: 8, fontWeight: 600 }}>
            Aucun audio chargé
          </div>
          <div
            style={{
              fontSize: 12,
              color: '#888',
              marginBottom: 20,
              maxWidth: 400,
              margin: '0 auto 20px',
            }}
          >
            Pour séparer les stems, tu dois d'abord charger un audio dans la page Studio.
          </div>
          <Link
            to="/studio"
            className="btn-action primary"
            style={{
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              justifyContent: 'center',
            }}
          >
            🎹 Aller au Studio
          </Link>
        </div>
      )}

      {/* PRÊT */}
      {engine.audioBuffer && !stems && (
        <>
          <div className="panel" style={{ padding: 16 }}>
            <div className="label-uppercase" style={{ fontSize: 10, color: '#666', marginBottom: 8 }}>
              FICHIER SOURCE
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                  flexShrink: 0,
                }}
              >
                🎵
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13,
                    color: '#fff',
                    fontWeight: 500,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {engine.fileName || 'Sans titre'}
                </div>
                <div className="mono" style={{ fontSize: 10, color: '#888', marginTop: 2 }}>
                  {engine.result?.duration.toFixed(1)}s · {engine.result?.sampleRate} Hz ·{' '}
                  {engine.result?.bpm} BPM
                </div>
              </div>
            </div>
          </div>

          <div
            className="panel"
            style={{
              padding: isMobile ? 16 : 24,
              borderColor: demucsOnline === true ? 'rgba(176, 176, 176, 0.3)' : 'var(--border)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 12 }}>✂️</div>
            <div style={{ fontSize: 14, color: '#fff', fontWeight: 600, marginBottom: 8 }}>
              Prêt à séparer
            </div>
            <div
              style={{
                fontSize: 11,
                color: '#888',
                marginBottom: 20,
                maxWidth: 400,
                margin: '0 auto 20px',
              }}
            >
              Le traitement prend en moyenne 1 à 5 minutes selon la durée du morceau.
            </div>

            <button
              onClick={handleSeparate}
              disabled={isSeparating || demucsOnline !== true}
              className="btn-action primary"
              style={{
                padding: '14px 32px',
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '1px',
                background:
                  isSeparating || demucsOnline !== true
                    ? 'var(--bg-2)'
                    : 'linear-gradient(135deg, #b0b0b0, #00b866)',
                color: isSeparating || demucsOnline !== true ? '#666' : '#000',
                borderColor: 'transparent',
                cursor: isSeparating || demucsOnline !== true ? 'not-allowed' : 'pointer',
                justifyContent: 'center',
              }}
            >
              {isSeparating ? '⏳ SÉPARATION EN COURS...' : '🎤 LANCER LA SÉPARATION'}
            </button>
          </div>

          <UploadProgress
            percent={uploadProgress.percent}
            loaded={uploadProgress.loaded}
            total={uploadProgress.total}
            visible={uploadProgress.visible}
            stage={uploadProgress.stage}
          />
        </>
      )}

      {/* RÉSULTATS */}
      {stems && (
        <>
          <div
            className="panel fade-in"
            style={{
              padding: 20,
              borderColor: 'rgba(176, 176, 176, 0.3)',
              background: 'linear-gradient(135deg, rgba(176, 176, 176, 0.05), transparent)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ fontSize: 32 }}>🎉</div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#b0b0b0', marginBottom: 4 }}>
                  {t('stems.done')}
                </div>
                <div style={{ fontSize: 11, color: '#888' }}>
                  {t('stems.done_sub')}
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
            }}
          >
            <StemCard
              icon="🎤"
              name="VOIX"
              description={t('stems.vocals')}
              color="#b0b0b0"
              url={stems.vocals}
              onDownload={() => handleDownload(stems.vocals, 'vocals.wav')}
            />
            <StemCard
              icon="🎸"
              name="INSTRUMENTAL"
              description={t('stems.instrumental')}
              color="#b0b0b0"
              url={stems.noVocals}
              onDownload={() => handleDownload(stems.noVocals, 'no_vocals.wav')}
            />
          </div>

          <div className="panel slide-in">
            <div className="panel-header">
              <span>🎚️ {t('stems.multi_track')}</span>
            </div>
            <div className="panel-body">
              <StemPlayer
                audioBuffer={engine.audioBuffer}
                stems={[
                  { id: 'vocals', name: 'VOIX', url: stems.vocals, color: '#b0b0b0', icon: '🎤' },
                  { id: 'no_vocals', name: 'INSTRUMENTAL', url: stems.noVocals, color: '#b0b0b0', icon: '🎸' },
                ].filter((s) => s.url)}
              />
            </div>
          </div>

          <ExportWav stems={stems} duration={engine.result?.duration ?? 0} />

          <div style={{ textAlign: 'center', display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn-action" onClick={shareStems} style={{ fontSize: 11 }}>
              🌐 {t('stems.share') || 'Partager'}
            </button>
            <button className="btn-action" onClick={() => setStems(null)} style={{ fontSize: 11 }}>
              🔄 {t('stems.new_separation')}
            </button>
          </div>
        </>
      )}

      {/* ✅ COMMUNAUTÉ STEMS */}
      <div style={{ marginTop: 8 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#b0b0b0', margin: '0 0 12px' }}>🌐 Communauté Stems</h3>
        {sharedStems.length === 0 ? (
          <div style={{ fontSize: 12, color: '#888' }}>Aucune séparation partagée pour l'instant.</div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {sharedStems.map((s) => {
              const vUrl = s.vocals_path ? supabase.storage.from('audio').getPublicUrl(s.vocals_path).data.publicUrl : null;
              const iUrl = s.instrumental_path ? supabase.storage.from('audio').getPublicUrl(s.instrumental_path).data.publicUrl : null;
              return (
                <div key={s.id} className="panel" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 140 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title}</div>
                    <div style={{ fontSize: 11, color: '#888' }}>⚡ {s.use_count || 0}</div>
                  </div>
                  {vUrl && <a href={vUrl} download className="btn-action" style={{ textDecoration: 'none', fontSize: 11 }}>🎤 Voix</a>}
                  {iUrl && <a href={iUrl} download className="btn-action" style={{ textDecoration: 'none', fontSize: 11 }}>🎸 Instr.</a>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

const StemCard: React.FC<{
  icon: string;
  name: string;
  description: string;
  color: string;
  url: string;
  onDownload: () => void;
}> = ({ icon, name, description, color, url, onDownload }) => (
  <div
    className="panel fade-in"
    style={{
      padding: 20,
      borderColor: `${color}40`,
      background: `linear-gradient(135deg, ${color}08, transparent)`,
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 10,
          background: `${color}15`,
          border: `1px solid ${color}40`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 22,
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div>
        <div className="label-uppercase" style={{ fontSize: 9, color: '#666', marginBottom: 2 }}>
          {t('stems.track_label')}
        </div>
        <div style={{ fontSize: 14, fontWeight: 700, color }}>{name}</div>
        <div style={{ fontSize: 10, color: '#888', marginTop: 2 }}>{description}</div>
      </div>
    </div>

    <audio src={url} controls style={{ width: '100%', height: 32, marginBottom: 12 }} />

    <button
      onClick={onDownload}
      className="btn-action"
      style={{
        width: '100%',
        color,
        borderColor: `${color}40`,
        background: `${color}10`,
        justifyContent: 'center',
      }}
    >
      💾 TÉLÉCHARGER WAV
    </button>
  </div>
);