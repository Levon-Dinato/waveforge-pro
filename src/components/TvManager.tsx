// src/components/TvManager.tsx
// Gestion de la chaîne TV ELEKTRAQ (programme + pubs), avec poussoirs d'activation.
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useTranslation } from 'react-i18next';

const GREEN = '#94c748';

const fmtDuration = (s: number) => {
  const sec = Number(s) || 0;
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return m > 0 ? `${m} min ${r.toString().padStart(2, '0')} s` : `${sec} s`;
};

interface TvManagerProps {
  colors: any;
  isDark: boolean;
}

export const TvManager: React.FC<TvManagerProps> = ({ colors, isDark }) => {
  const { t } = useTranslation();
  const [clips, setClips] = useState<any[]>([]);
  const [ads, setAds] = useState<any[]>([]);
  const [adInterval, setAdInterval] = useState(30);
  const [intervalInput, setIntervalInput] = useState('30');
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'program' | 'ads'>('program');
  const [filter, setFilter] = useState<'all' | 'on' | 'off'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ title: '', video_url: '', duration: '' });
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);

  const fetchData = async () => {
    const { data: clipsData } = await supabase.from('tv_videos').select('*').eq('is_ad', false).order('position', { ascending: true });
    const { data: adsData } = await supabase.from('tv_videos').select('*').eq('is_ad', true).order('position', { ascending: true });
    const { data: settingsData } = await supabase.from('tv_settings').select('*').single();
    setClips(clipsData || []);
    setAds(adsData || []);
    const interval = settingsData?.ad_interval_minutes || 30;
    setAdInterval(interval);
    setIntervalInput(String(interval));
  };

  useEffect(() => {
    fetchData().finally(() => setLoading(false));
  }, []);

  useEffect(() => { setPage(1); }, [tab, filter]);

  const openAdd = () => {
    setEditing(null);
    setForm({ title: '', video_url: '', duration: '' });
    setModalOpen(true);
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({ title: item.title || '', video_url: item.video_url || '', duration: item.duration ? String(item.duration) : '' });
    setModalOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.video_url.trim()) return;
    setSaving(true);
    const isAd = tab === 'ads';
    const duration = form.duration.trim() ? parseInt(form.duration, 10) : (isAd ? 15 : 240);
    const payload = {
      title: form.title.trim() || (isAd ? 'Pub' : 'Clip'),
      video_url: form.video_url.trim(),
      duration,
      is_ad: isAd,
    };
    let error = null;
    if (editing) {
      const res = await supabase.from('tv_videos').update(payload).eq('id', editing.id);
      error = res.error;
    } else {
      const position = isAd ? ads.length : clips.length;
      const res = await supabase.from('tv_videos').insert({ ...payload, position, in_tv: true });
      error = res.error;
    }
    setSaving(false);
    if (error) { alert(t('tvPage.errorPrefix') + error.message); return; }
    setModalOpen(false);
    await fetchData();
  };

  const remove = async (id: string) => {
    if (!window.confirm(t('tvPage.confirmDelete'))) return;
    await supabase.from('tv_videos').delete().eq('id', id);
    await fetchData();
  };

  const move = async (index: number, dir: -1 | 1) => {
    const list = tab === 'program' ? clips : ads;
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const newList = [...list];
    [newList[index], newList[target]] = [newList[target], newList[index]];
    if (tab === 'program') setClips(newList); else setAds(newList);
    await Promise.all(newList.map((item, i) => supabase.from('tv_videos').update({ position: i }).eq('id', item.id)));
    await fetchData();
  };

  // Poussoir : active/désactive la diffusion sur la TV
  const toggleItem = async (item: any) => {
    const next = !item.in_tv;
    await supabase.from('tv_videos').update({ in_tv: next }).eq('id', item.id);
    if (tab === 'program') setClips((prev) => prev.map((c) => (c.id === item.id ? { ...c, in_tv: next } : c)));
    else setAds((prev) => prev.map((a) => (a.id === item.id ? { ...a, in_tv: next } : a)));
  };

  const saveInterval = async () => {
    const val = parseInt(intervalInput, 10);
    if (!val || val < 1) return;
    await supabase.from('tv_settings').update({ ad_interval_minutes: val }).eq('id', true);
    setAdInterval(val);
  };

  const allItems = tab === 'program' ? clips : ads;
  const list = allItems.filter((item) => {
    if (filter === 'on') return item.in_tv;
    if (filter === 'off') return !item.in_tv;
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(list.length / 10));
  const safePage = Math.min(page, totalPages);
  const pagedList = list.slice((safePage - 1) * 10, safePage * 10);

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '10px 12px', background: colors.inputBg,
    border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain,
    fontSize: 14, outline: 'none', boxSizing: 'border-box',
  };

  const tabBtn = (id: 'program' | 'ads', label: string, count: number): React.CSSProperties => ({
    padding: '10px 18px', background: tab === id ? GREEN : 'transparent',
    color: tab === id ? '#000' : colors.textMain,
    border: `1px solid ${tab === id ? GREEN : colors.border}`,
    borderRadius: 10, fontWeight: 800, fontSize: 13, cursor: 'pointer',
    display: 'flex', alignItems: 'center', gap: 8,
  });

  const filterBtn = (id: 'all' | 'on' | 'off', label: string): React.CSSProperties => ({
    padding: '7px 14px', background: filter === id ? (colors.inputBg) : 'transparent',
    color: filter === id ? colors.textMain : colors.textMuted,
    border: `1px solid ${filter === id ? colors.textMuted : colors.border}`,
    borderRadius: 20, fontWeight: 700, fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap',
  });

  return (
    <div>
      {/* En-tête */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: colors.textMain }}>📺 {t('tvPage.manageTitle')}</h2>
          <p style={{ margin: '8px 0 0', fontSize: 13, color: colors.textMuted }}>
            {clips.length} {t('tvPage.clip').toLowerCase()}{clips.length > 1 ? 's' : ''} · {ads.length} pub{ads.length > 1 ? 's' : ''}
            {' '}· <span style={{ color: GREEN }}>{clips.filter((c) => c.in_tv).length} {t('tvPage.onTv').toLowerCase()}</span>
          </p>
        </div>
        <button onClick={openAdd} style={{ padding: '11px 20px', background: GREEN, color: '#000', border: 'none', borderRadius: 10, fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>
          + {tab === 'program' ? t('tvPage.addClip') : t('tvPage.addAd')}
        </button>
      </div>

      {/* Onglets */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <button onClick={() => { setTab('program'); setFilter('all'); }} style={tabBtn('program', '📺 ' + t('tvPage.programTab'), clips.length)}>
          {t('tvPage.programTab')} <span style={{ opacity: 0.7 }}>({clips.length})</span>
        </button>
        <button onClick={() => { setTab('ads'); setFilter('all'); }} style={tabBtn('ads', '📢 ' + t('tvPage.adsTab'), ads.length)}>
          {t('tvPage.adsTab')} <span style={{ opacity: 0.7 }}>({ads.length})</span>
        </button>
      </div>

      {/* Barre d'outils : filtre + intervalle */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={() => setFilter('all')} style={filterBtn('all', t('tvPage.filterAll'))}>{t('tvPage.filterAll')}</button>
          <button onClick={() => setFilter('on')} style={filterBtn('on', t('tvPage.filterOn'))}>● {t('tvPage.filterOn')}</button>
          <button onClick={() => setFilter('off')} style={filterBtn('off', t('tvPage.filterOff'))}>○ {t('tvPage.filterOff')}</button>
        </div>

        {tab === 'program' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: colors.textMuted }}>{t('tvPage.adInterval')}</span>
            <input value={intervalInput} onChange={(e) => setIntervalInput(e.target.value)} type="number" min="1" style={{ width: 64, ...inputStyle, padding: '8px 10px' }} />
            <span style={{ fontSize: 12, color: colors.textMuted }}>{t('tvPage.minutes')}</span>
            <button onClick={saveInterval} style={{ padding: '8px 14px', background: GREEN, color: '#000', border: 'none', borderRadius: 8, fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>{t('tvPage.save')}</button>
          </div>
        )}
      </div>

      {/* Liste */}
      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: colors.textMuted }}>{t('tvPage.loading')}</div>
      ) : (
        <>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {pagedList.map((item, i) => {
            const idx = (safePage - 1) * 10 + i;
            return (
            <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 12, opacity: item.in_tv ? 1 : 0.55 }}>
              {/* Position */}
              <div style={{ width: 26, textAlign: 'center', fontSize: 12, fontWeight: 800, color: colors.textMuted, flexShrink: 0 }}>#{idx + 1}</div>

              {/* Réordonnancement (programme seulement) */}
              {tab === 'program' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }}>
                  <button onClick={() => move(idx, -1)} disabled={idx === 0} style={{ background: 'transparent', border: 'none', color: idx === 0 ? 'transparent' : colors.textMuted, cursor: idx === 0 ? 'default' : 'pointer', fontSize: 13, lineHeight: 1, padding: '2px 4px' }}>▲</button>
                  <button onClick={() => move(idx, 1)} disabled={idx === list.length - 1} style={{ background: 'transparent', border: 'none', color: idx === list.length - 1 ? 'transparent' : colors.textMuted, cursor: idx === list.length - 1 ? 'default' : 'pointer', fontSize: 13, lineHeight: 1, padding: '2px 4px' }}>▼</button>
                </div>
              )}

              {/* Infos */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: colors.textMain, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.is_ad && <span style={{ color: '#ff9f43', marginRight: 6 }}>📢</span>}
                  {item.title}
                </div>
                <div style={{ fontSize: 12, color: colors.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2 }}>{item.video_url}</div>
              </div>

              {/* Durée */}
              <div style={{ fontSize: 12, fontWeight: 700, color: colors.textMuted, flexShrink: 0, whiteSpace: 'nowrap' }}>{fmtDuration(item.duration)}</div>

              {/* Poussoir : à l'antenne / hors ligne */}
              <button onClick={() => toggleItem(item)} title={item.in_tv ? t('tvPage.onTv') : t('tvPage.offTv')} style={{ width: 42, height: 24, borderRadius: 12, background: item.in_tv ? GREEN : colors.border, border: 'none', cursor: 'pointer', position: 'relative', flexShrink: 0, transition: 'background 0.2s' }}>
                <span style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: item.in_tv ? 21 : 3, transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />
              </button>

              {/* Actions */}
              <button onClick={() => openEdit(item)} style={{ background: 'rgba(148,199,72,0.12)', border: 'none', color: GREEN, borderRadius: 8, padding: '8px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{t('tvPage.edit')}</button>
              <button onClick={() => remove(item.id)} style={{ background: 'rgba(255,45,85,0.12)', border: 'none', color: '#ff5c7a', borderRadius: 8, padding: '8px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{t('tvPage.delete')}</button>
            </div>
            );
          })}
          {list.length === 0 && <div style={{ padding: 40, textAlign: 'center', color: colors.textMuted }}>{t('tvPage.noVideosList')}</div>}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, padding: '14px 0 0', marginTop: 12, borderTop: `1px solid ${colors.border}` }}>
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={safePage === 1} style={{ background: 'transparent', border: `1px solid ${colors.border}`, color: safePage === 1 ? 'transparent' : colors.textMain, borderRadius: 8, padding: '6px 14px', cursor: safePage === 1 ? 'default' : 'pointer', fontWeight: 800 }}>←</button>
            <span style={{ fontSize: 13, color: colors.textMuted, fontWeight: 700 }}>{safePage} / {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={safePage === totalPages} style={{ background: 'transparent', border: `1px solid ${colors.border}`, color: safePage === totalPages ? 'transparent' : colors.textMain, borderRadius: 8, padding: '6px 14px', cursor: safePage === totalPages ? 'default' : 'pointer', fontWeight: 800 }}>→</button>
          </div>
        )}
        </>
      )}

      {/* Modal ajout / édition */}
      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, backdropFilter: 'blur(4px)' }} onClick={() => setModalOpen(false)}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 480, background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 14, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: colors.textMain }}>
              {editing ? t('tvPage.edit') : (tab === 'program' ? t('tvPage.addClip') : t('tvPage.addAd'))}
            </h3>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={tab === 'program' ? t('tvPage.clipTitlePlaceholder') : t('tvPage.adTitlePlaceholder')} style={inputStyle} />
            <input value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} placeholder={t('tvPage.urlPlaceholder')} style={inputStyle} required />
            <input value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder={t('tvPage.duration')} type="number" min="1" style={inputStyle} />
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
              <button type="button" onClick={() => setModalOpen(false)} style={{ padding: '10px 16px', background: 'transparent', border: `1px solid ${colors.border}`, color: colors.textMuted, borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>
                {t('tvPage.cancel')}
              </button>
              <button type="submit" disabled={saving} style={{ padding: '10px 18px', background: GREEN, color: '#000', border: 'none', borderRadius: 8, fontWeight: 800, cursor: 'pointer' }}>
                {saving ? t('tvPage.adding') : t('tvPage.save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
