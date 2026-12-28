import { useState } from 'react';
import { api } from '../api';
import { BODY_POINTS } from '../categories';
import { downscale, type SizedImage } from '../image';
import type { BodyPoint, Me, Pt } from '../types';
import { AnchorPicker } from './AnchorPicker';
import { Modal } from './Modal';

export function MePhotoModal({ me, onSaved, onClose }: { me: Me | null; onSaved: (me: Me) => void; onClose: () => void }) {
  const [photo, setPhoto] = useState<SizedImage | null>(me ? { dataUrl: me.image, width: me.width, height: me.height } : null);
  const [isNew, setIsNew] = useState(false);
  const [points, setPoints] = useState<Record<string, Pt | undefined>>(me?.points ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setPhoto(await downscale(file, 1600, 'image/jpeg', 0.9));
    setIsNew(true);
    setPoints({});
  };

  const complete = BODY_POINTS.every((p) => points[p.key]);

  const save = async () => {
    if (!photo || !complete) return;
    setBusy(true);
    try {
      const saved = await api.saveMe({
        image: isNew ? photo.dataUrl : undefined,
        width: photo.width,
        height: photo.height,
        points: points as Record<BodyPoint, Pt>,
      });
      onSaved(saved);
      onClose();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Your photo" onClose={onClose}>
      <div className="step-body">
        <p className="muted">
          Stand facing the camera with your arms slightly away from your sides, in fitted clothes. Then mark the points
          your clothes snap to. You only do this once.
        </p>
        <label className="btn">
          <input type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          {photo ? 'Choose a different photo' : 'Choose a photo of you'}
        </label>
        {photo && (
          <AnchorPicker
            src={photo.dataUrl}
            width={photo.width}
            height={photo.height}
            points={BODY_POINTS}
            value={points}
            onChange={setPoints}
          />
        )}
        {error && <p className="error">{error}</p>}
        <div className="row">
          <span className="spacer" />
          <button className="btn primary" disabled={!photo || !complete || busy} onClick={save}>
            Save
          </button>
        </div>
      </div>
    </Modal>
  );
}
