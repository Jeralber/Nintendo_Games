'use client';

import { useEffect, useMemo, useState, useRef } from 'react';
import styles from './dashboard.module.css';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const router = useRouter();
  const [games, setGames] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [showView, setShowView] = useState(false);
  const [selectedGame, setSelectedGame] = useState(null);

  const emptyForm = useMemo(() => ({
    title: '',
    platform_id: '',
    category_id: '',
    cover: '',
    year: new Date().getFullYear(),
  }), []);

  const [form, setForm] = useState(emptyForm);
  const isEditing = Boolean(selectedGame && showForm);

  const fileInputRef = useRef(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverPreview, setCoverPreview] = useState('');
  const [viewLoading, setViewLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [gRes, pRes, cRes] = await Promise.all([
          fetch('/api/games'),
          fetch('/api/platforms'),
          fetch('/api/categories'),
        ]);
        const [{ games }, { platforms }, { categories }] = await Promise.all([
          gRes.json(),
          pRes.json(),
          cRes.json(),
        ]);
        setGames(games || []);
        setPlatforms(platforms || []);
        setCategories(categories || []);
      } catch (e) {
        setError('No se pudo cargar la información');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (showForm) {
      if (isEditing && selectedGame?.cover) {
        setCoverPreview(selectedGame.cover);
      } else {
        setCoverPreview('');
      }
    }
  }, [showForm, isEditing, selectedGame]);

  const openCreate = () => {
    setSelectedGame(null);
    setForm(emptyForm);
    setCoverPreview('');
    setShowForm(true);
  };

  const openEdit = (game) => {
    setSelectedGame(game);
    setForm({
      title: game.title || '',
      platform_id: game.platform_id,
      category_id: game.category_id,
      cover: game.cover || '',
      year: game.year || new Date().getFullYear(),
    });
    setCoverPreview(game.cover || '');
    setShowForm(true);
  };

  const openView = async (game) => {
    const id = game?.id ?? game;
    try {
      setViewLoading(true);
      const res = await fetch(`/api/games/${id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedGame(data.game || game);
      } else {
        setSelectedGame(game);
      }
    } catch {
      setSelectedGame(game);
    } finally {
      setShowView(true);
      setViewLoading(false);
    }
  };

  const closeModals = () => {
    setShowForm(false);
    setShowView(false);
    setSelectedGame(null);
    setForm(emptyForm);
    setCoverPreview('');
    setError('');
    setSaving(false);
    setUploadingCover(false);
  };

  const refreshGames = async () => {
    const res = await fetch('/api/games');
    const data = await res.json();
    setGames(data.games || []);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login');
    }
  };

  const handleDelete = async (game) => {
    const ok = confirm(`¿Eliminar "${game.title}"?`);
    if (!ok) return;
    try {
      setSaving(true);
      const res = await fetch(`/api/games/${game.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al eliminar');
      }
      await refreshGames();
    } catch (e) {
      alert(e.message || 'Error al eliminar');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const payload = {
      title: form.title?.trim(),
      platform_id: Number(form.platform_id),
      category_id: Number(form.category_id),
      cover: form.cover?.trim(),
      year: Number(form.year),
    };

    try {
      const url = isEditing ? `/api/games/${selectedGame.id}` : '/api/games';
      const method = isEditing ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error al guardar');
      }

      await refreshGames();
      closeModals();
    } catch (e) {
      setError(e.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handlePickCover = () => fileInputRef.current?.click();

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCover(true);
      // Preview inmediata
      const localUrl = URL.createObjectURL(file);
      setCoverPreview(localUrl);

      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al subir');

      setForm((f) => ({ ...f, cover: data.url }));
    } catch (err) {
      alert(err.message || 'Error al subir portada');
      setCoverPreview('');
    } finally {
      setUploadingCover(false);
    }
  };

  return (
    <div className={styles.screen}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <h2 className={styles.title}>Administrar videoJuegos</h2>
          <button className={styles.closeBtn} onClick={handleLogout} aria-label="Cerrar sesión">✕</button>
        </div>

        <button className={styles.addButton} onClick={openCreate}>
          <span className={styles.addIcon}>＋</span> Adicionar
        </button>

        <div className={styles.list}>
          {loading ? (
            <div className={styles.empty}>Cargando juegos...</div>
          ) : games.length === 0 ? (
            <div className={styles.empty}>Aún no hay juegos. ¡Agrega el primero!</div>
          ) : (
            games.map((g) => (
              <div key={g.id} className={styles.card}>
                <div className={styles.left}>
                  <div className={styles.cover}>
                    {g.cover ? (
                      <img src={g.cover} alt={g.title} />
                    ) : (
                      <div className={styles.coverFallback}>{(g.title || 'NG')[0]}</div>
                    )}
                  </div>
                  <div className={styles.texts}>
                    <div className={styles.platformName}>{g.platform?.name ?? 'Sin plataforma'}</div>
                    <div className={styles.gameTitle}>{g.title}</div>
                  </div>
                </div>
                <div className={styles.actions}>
                  <button className={styles.iconBtn} onClick={() => openView(g)} title="Ver">🔍</button>
                  <button className={styles.iconBtn} onClick={() => openEdit(g)} title="Editar">✏️</button>
                  <button className={styles.iconBtnDanger} onClick={() => handleDelete(g)} title="Eliminar" disabled={saving}>🗑️</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

   
      {showView && selectedGame && (
        <div className={styles.modalBackdrop} onClick={closeModals}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>Detalle del juego</h3>
            <div className={styles.modalContent}>
              <div className={styles.modalRow}><strong>Título:</strong> {selectedGame.title}</div>
              <div className={styles.modalRow}><strong>Plataforma:</strong> {selectedGame.platform?.name ?? selectedGame.platform_id}</div>
              <div className={styles.modalRow}><strong>Categoría:</strong> {selectedGame.category?.name ?? selectedGame.category_id}</div>
              <div className={styles.modalRow}><strong>Año:</strong> {selectedGame.year}</div>
              {selectedGame.cover && (
                <div className={styles.modalImage}>
                  <img src={selectedGame.cover} alt={selectedGame.title} />
                </div>
              )}
            </div>
            <button className={styles.modalClose} onClick={closeModals}>Cerrar</button>
          </div>
        </div>
      )}

  
      {showView && selectedGame && (
        <div className={styles.sheet}>
          <div className={styles.sheetHeader}>
            <button className={styles.navBack} onClick={() => setShowView(false)} aria-label="Atrás">‹</button>
            <h1 className={styles.sheetTitle}>Consultar VideoJuego</h1>
            <button className={styles.navClose} onClick={() => setShowView(false)} aria-label="Cerrar">✕</button>
          </div>

          <div className={styles.sheetBody}>
            <div className={styles.coverPicker} aria-hidden="true" style={{ cursor: 'default' }}>
              {selectedGame.cover ? (
                <img src={selectedGame.cover} alt={selectedGame.title} className={styles.coverImg} />
              ) : (
                <div className={styles.cameraIcon}>📷</div>
              )}
            </div>

            {viewLoading ? (
              <div className={styles.coverLoading}>Cargando...</div>
            ) : (
              <div className={styles.viewRows}>
                <div className={styles.viewRow}>
                  <div className={`${styles.viewCell} ${styles.viewLabel}`}>Título:</div>
                  <div className={`${styles.viewCell} ${styles.viewValue}`}>{selectedGame.title}</div>
                </div>
                <div className={styles.viewRow}>
                  <div className={`${styles.viewCell} ${styles.viewLabel}`}>Consola:</div>
                  <div className={`${styles.viewCell} ${styles.viewValue}`}>{selectedGame.platform?.name ?? selectedGame.platform_id}</div>
                </div>
                <div className={styles.viewRow}>
                  <div className={`${styles.viewCell} ${styles.viewLabel}`}>Categoría:</div>
                  <div className={`${styles.viewCell} ${styles.viewValue}`}>{selectedGame.category?.name ?? selectedGame.category_id}</div>
                </div>
                <div className={styles.viewRow}>
                  <div className={`${styles.viewCell} ${styles.viewLabel}`}>Año:</div>
                  <div className={`${styles.viewCell} ${styles.viewValue}`}>{selectedGame.year}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      
      {showForm && (
        <div className={styles.sheet}>
          <div className={styles.sheetHeader}>
            <button className={styles.navBack} onClick={closeModals} aria-label="Atrás">‹</button>
            <h1 className={styles.sheetTitle}>
              {isEditing ? 'Modificar VideoJuego' : 'Adicionar VideoJuego'}
            </h1>
            <button className={styles.navClose} onClick={closeModals} aria-label="Cerrar">✕</button>
          </div>
          <div className={styles.sheetBody}>
       


            <div className={styles.modalBackdrop}>
              <div className={styles.formCard}>
                <div className={styles.formHeader}>
                  <button
                    className={styles.navBack}
                    onClick={closeModals}
                    aria-label="Volver"
                  >
                    ‹
                  </button>
                  <h2 className={styles.formTitle}>
                    {isEditing ? 'Modificar VideoJuego' : 'Adicionar VideoJuego'}
                  </h2>
                  <button
                    className={styles.navClose}
                    onClick={closeModals}
                    aria-label="Cerrar"
                  >
                    ✕
                  </button>
                </div>

                <div className={styles.formBody}>
                  <div className={styles.coverPicker} onClick={handlePickCover} aria-label="Seleccionar portada">
                    {uploadingCover ? (
                      <div className={styles.coverLoading}>Subiendo...</div>
                    ) : coverPreview ? (
                      <img src={coverPreview} alt="Portada" className={styles.coverImg} />
                    ) : (
                      <div className={styles.cameraIcon}>📷</div>
                    )}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    onChange={handleFileChange}
                    className={styles.fileInput}
                  />

                  <form className={styles.cardForm} onSubmit={handleSubmit}>
                    <input
                      className={styles.cardInput}
                      type="text"
                      placeholder="Título"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                      maxLength={32}
                    />


                    <div className={styles.selectWrapper}>
                      <select
                        className={styles.cardInput}
                        value={form.platform_id}
                        onChange={(e) => setForm({ ...form, platform_id: e.target.value })}
                        required
                      >
                        <option value="">Seleccione Consola...</option>
                        {platforms.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                      <span className={styles.selectArrow}>▼</span>
                    </div>

                    <div className={styles.selectWrapper}>
                      <select
                        className={styles.cardInput}
                        value={form.category_id}
                        onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                        required
                      >
                        <option value="">Seleccione Categoría...</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <span className={styles.selectArrow}>▼</span>
                    </div>

                    <div className={styles.inputWithIcon}>
                      <input
                        className={styles.cardInput}
                        type="text"
                        placeholder={isEditing ? "Cambiar Portada (opcional)" : "Subir Portada (opcional)"}
                        value={form.cover}
                        onChange={(e) => setForm({ ...form, cover: e.target.value })}
                        readOnly={uploadingCover || coverPreview}
                        maxLength={200}
                        style={{ 
                          cursor: (uploadingCover || coverPreview) ? 'default' : 'text',
                          backgroundColor: (uploadingCover || coverPreview) ? '#f5f5f5' : 'transparent'
                        }}
                      />
                      <button 
                        type="button" 
                        className={styles.iconInline} 
                        onClick={handlePickCover}
                        aria-label="Seleccionar imagen"
                      >
                        📷
                      </button>
                    </div>

                    <input
                      className={styles.cardInput}
                      type="number"
                      placeholder="Año"
                      min="1970"
                      max={new Date().getFullYear() + 5}
                      value={form.year}
                      onChange={(e) => setForm({ ...form, year: e.target.value })}
                      required
                    />

                    {error && <div className={styles.formError}>{error}</div>}

                    <div className={styles.formActions}>
                      <button
                        type="button"
                        className={styles.modalSecondary}
                        onClick={closeModals}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className={styles.modalPrimary}
                        disabled={saving || uploadingCover}
                      >
                        {saving ? 'Guardando...' : (isEditing ? 'Modificar' : 'Guardar')}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}