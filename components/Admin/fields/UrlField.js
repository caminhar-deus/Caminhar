import { useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import styles from '../styles/form.module.css';
import { extractYoutubeId } from '@/lib/media/youtube';
import { extractSpotifyId } from '@/lib/media/spotify';

/**
 * Campo de URL com validação e preview (YouTube, Spotify, etc)
 * @param {Object} props - Propriedades do componente
 * @param {string} props.name - Nome do campo
 * @param {string} props.label - Label exibida
 * @param {string} props.value - URL atual
 * @param {Function} props.onChange - Handler de mudança
 * @param {string} [props.platform='generic'] - Plataforma (youtube, spotify, generic)
 * @param {boolean} [props.showPreview=false] - Se deve mostrar preview
 * @param {boolean} [props.required=false] - Se é obrigatório
 * @param {string} [props.placeholder] - Placeholder
 * @param {string} [props.error] - Mensagem de erro
 * @param {string} [props.hint] - Texto de ajuda
 * @param {Function} [props.validate] - Função de validação customizada
 * @param {string} [props.className] - Classe CSS adicional
 */
export default function UrlField({
  name,
  label,
  value,
  onChange,
  platform = 'generic',
  showPreview = false,
  required = false,
  placeholder,
  error,
  hint,
  validate,
  className = ''
}) {
  const [validationError, setValidationError] = useState('');
  const normalizedValue = value ?? '';

  // Extrai ID do YouTube usando helper centralizado
  const getYouTubeId = useCallback((url) => {
    return extractYoutubeId(url);
  }, []);

  // Extrai ID do Spotify usando helper centralizado
  const getSpotifyId = useCallback((url) => {
    return extractSpotifyId(url);
  }, []);

  // Valida a URL
  const validateUrl = useCallback((url) => {
    if (!url) return required ? 'URL é obrigatória' : '';
    
    try {
      new URL(url);
    } catch {
      return 'URL inválida';
    }

    if (platform === 'youtube' && !getYouTubeId(url)) {
      return 'URL do YouTube inválida. Formatos aceitos: youtube.com/watch?v=ID, youtu.be/ID';
    }

    if (platform === 'spotify' && !getSpotifyId(url)) {
      return 'URL do Spotify inválida. Use: open.spotify.com/track/ID';
    }

    if (validate) {
      return validate(url);
    }

    return '';
  }, [platform, required, getYouTubeId, getSpotifyId, validate]);

  const handleChange = (e) => {
    const newValue = e.target.value;
    onChange(e);
    
    const error = validateUrl(newValue);
    setValidationError(error);
  };

  // Gera preview baseado na plataforma
  const renderPreview = () => {
    if (!normalizedValue) return null;

    const youtubeId = getYouTubeId(normalizedValue);
    const spotifyId = getSpotifyId(normalizedValue);

    if (platform === 'youtube' && youtubeId) {
      return (
        <div className={styles.previewSection}>
          <p className={styles.previewLabel}>Pré-visualização</p>
          <div className={styles.videoPreview}>
            <iframe
              src={`https://www.youtube.com/embed/${youtubeId}?autoplay=0`}
              width="320"
              height="180"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title="Pré-visualização do vídeo"
            />
          </div>
        </div>
      );
    }

    if (platform === 'spotify' && spotifyId) {
      return (
        <div className={styles.previewSection}>
          <p className={styles.previewLabel}>Pré-visualização</p>
          <iframe
            data-testid="embed-iframe"
            className={styles.spotifyPreviewIframe}
            src={`https://open.spotify.com/embed/track/${spotifyId}?utm_source=generator&theme=0`}
            width="100%"
            height="160"
            frameBorder="0"
            allowFullScreen
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            title="Pré-visualização do Spotify"
          />
        </div>
      );
    }

    return null;
  };

  // Placeholders específicos por plataforma
  const platformPlaceholders = {
    youtube: 'https://www.youtube.com/watch?v=...',
    spotify: 'https://open.spotify.com/track/...',
    generic: 'https://...'
  };

  const activeError = validationError || error;
  const errorId = activeError ? `${name}-error` : null;
  const hintId = hint && !activeError ? `${name}-hint` : null;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`${styles.formGroup} ${className}`}>
      <label htmlFor={name}>
        {label}
        {required && <span className={styles.requiredMark} aria-hidden="true">*</span>}
      </label>
      <input
        id={name}
        type="url"
        name={name}
        value={normalizedValue}
        onChange={handleChange}
        placeholder={placeholder || (Object.hasOwn(platformPlaceholders, platform) ? platformPlaceholders[platform] : '')}
        required={required}
        aria-invalid={activeError ? 'true' : undefined}
        aria-describedby={describedBy}
        className={styles.input}
      />
      {activeError && (
        <small id={errorId} role="alert" className={styles.fieldError}>
          {activeError}
        </small>
      )}
      {hint && !activeError && (
        <small id={hintId} className={styles.formHint}>{hint}</small>
      )}
      
      {showPreview && renderPreview()}
    </div>
  );
}

UrlField.propTypes = {
  name: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  platform: PropTypes.oneOf(['youtube', 'spotify', 'generic']),
  showPreview: PropTypes.bool,
  required: PropTypes.bool,
  placeholder: PropTypes.string,
  error: PropTypes.string,
  hint: PropTypes.string,
  validate: PropTypes.func,
  className: PropTypes.string
};
