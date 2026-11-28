import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { X, Download, Share2, Check, MapPin, Clock, Car, Ticket } from 'lucide-react';
import type { ParkingSession } from '../types/parking';
import { calculateParkingFee } from '../utils/parkingLogic';
import { useParking } from '../context/ParkingContext';
import { qrColors, palette } from '../theme/palette';

interface DigitalTicketModalProps {
  session: ParkingSession;
  onClose: () => void;
  onNavigate?: () => void;
}

export function DigitalTicketModal({
  session,
  onClose,
  onNavigate,
}: DigitalTicketModalProps) {
  const { settings } = useParking();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [shareFeedback, setShareFeedback] = useState<string>('');

  const qrPayload = `WMC|${session.slotId}|${session.vehiclePlate}|${session.ticketId}`;
  const fee =
    session.status === 'completed' && typeof session.feePaid === 'number'
      ? session.feePaid
      : calculateParkingFee(session.startTime, settings.hourlyRate, session.endTime);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayload, {
      width: 240,
      margin: 2,
      color: { dark: qrColors.fgColor, light: qrColors.bgColor },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrPayload]);

  const handleDownloadPng = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 980;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Burgundy / Wine luxury card background
    ctx.fillStyle = '#130305';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header gradient bar
    const grad = ctx.createLinearGradient(0, 0, 760, 150);
    grad.addColorStop(0, '#3D0C14');
    grad.addColorStop(1, '#2B0609');
    ctx.fillStyle = grad;
    ctx.fillRect(36, 36, 688, 128);

    ctx.fillStyle = '#CDAA74';
    ctx.font = 'bold 32px "Cormorant Garamond", Georgia, serif';
    ctx.fillText("ParkTrace", 64, 92);
    ctx.font = '600 16px "Hanken Grotesk", sans-serif';
    ctx.fillStyle = '#F6ECE2';
    ctx.fillText('DIGITAL PARKING PASS · VERIFIED BAY MEMORY', 64, 128);

    // Main ticket surface
    ctx.fillStyle = '#FBF7F1';
    ctx.fillRect(36, 164, 688, 780);

    ctx.fillStyle = '#6B5548';
    ctx.font = '600 15px "Hanken Grotesk", sans-serif';
    ctx.fillText('VEHICLE REGISTRATION', 68, 218);

    ctx.fillStyle = '#2B0609';
    ctx.font = 'bold 36px monospace';
    ctx.fillText(session.vehiclePlate, 68, 262);

    ctx.fillStyle = '#6B5548';
    ctx.font = '600 15px "Hanken Grotesk", sans-serif';
    ctx.fillText('PARKING BAY / SLOT', 440, 218);

    ctx.fillStyle = '#7A1F2B';
    ctx.font = 'bold 36px monospace';
    ctx.fillText(session.slotId, 440, 262);

    // Divider line
    ctx.strokeStyle = '#E0CFBA';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(68, 290);
    ctx.lineTo(692, 290);
    ctx.stroke();

    ctx.fillStyle = '#6B5548';
    ctx.font = '500 14px "Hanken Grotesk", sans-serif';
    ctx.fillText('FACILITY NAME', 68, 330);
    ctx.fillStyle = '#2B0609';
    ctx.font = 'bold 18px "Hanken Grotesk", sans-serif';
    ctx.fillText(session.facilityName, 68, 355);

    ctx.fillStyle = '#6B5548';
    ctx.font = '500 14px "Hanken Grotesk", sans-serif';
    ctx.fillText('LEVEL & ZONE', 68, 400);
    ctx.fillStyle = '#2B0609';
    ctx.font = 'bold 18px "Hanken Grotesk", sans-serif';
    ctx.fillText(
      `${session.floor === 'B1' ? 'Basement 1' : 'Basement 2'} · ${
        session.zone === 'ZA' ? 'Zone A' : 'Zone B'
      } · ${session.row}`,
      68,
      425
    );

    ctx.fillStyle = '#6B5548';
    ctx.font = '500 14px "Hanken Grotesk", sans-serif';
    ctx.fillText('CHECK-IN TIMESTAMP', 68, 470);
    ctx.fillStyle = '#2B0609';
    ctx.font = '600 16px monospace';
    ctx.fillText(new Date(session.startTime).toLocaleString(), 68, 495);

    ctx.fillStyle = '#6B5548';
    ctx.font = '500 14px "Hanken Grotesk", sans-serif';
    ctx.fillText('TICKET ID', 68, 540);
    ctx.fillStyle = '#4F6B3A';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(session.ticketId, 68, 565);

    // QR Image
    if (qrDataUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = qrDataUrl;
      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });
      ctx.drawImage(img, 440, 310, 240, 240);
    }

    ctx.fillStyle = '#6B5548';
    ctx.font = '500 13px "Hanken Grotesk", sans-serif';
    ctx.fillText(
      'Scan at any elevator pillar kiosk to pull up turn-by-turn indoor directions.',
      68,
      880
    );

    const link = document.createElement('a');
    link.download = `ticket-${session.vehiclePlate}-${session.slotId}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Digital parking pass"
    >
      <div className="w-full max-w-lg card bg-cream-50 border border-gold-400/60 p-0 overflow-hidden shadow-lift animate-in fade-in zoom-in-95 duration-200">
        {/* Header Bar */}
        <div className="bg-wine-panel p-5 text-cream-100 flex items-center justify-between border-b border-gold-400/30">
          <div className="flex items-center gap-2.5">
            <Ticket className="w-5 h-5 text-gold-300" />
            <h3 className="font-display font-semibold text-lg sm:text-xl text-gold-300">
              Digital Parking Pass
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-cream-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-cream-100 border border-line">
            <div className="text-center sm:text-left">
              <span className="text-xs text-ink-muted uppercase tracking-wider font-semibold">
                Vehicle Plate
              </span>
              <p className="text-2xl font-mono font-bold text-wine-900 mt-0.5">
                {session.vehiclePlate}
              </p>
              <p className="text-xs text-ink-soft">
                {session.vehicleType}
                {session.model ? ` · ${session.model}` : ''}
              </p>
            </div>

            <div className="text-center sm:text-right">
              <span className="text-xs text-ink-muted uppercase tracking-wider font-semibold">
                Assigned Bay
              </span>
              <p className="text-2xl font-mono font-bold text-wine-700 mt-0.5">
                {session.slotId}
              </p>
              <p className="text-xs text-ink-soft">
                {session.floor === 'B1' ? 'Basement 1' : 'Basement 2'} ·{' '}
                {session.zone === 'ZA' ? 'Zone A' : 'Zone B'}
              </p>
            </div>
          </div>

          <div className="flex justify-center p-3 rounded-xl bg-cream-100 border border-line">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR pass for ${session.vehiclePlate}`}
                className="w-48 h-48 object-contain rounded-lg shadow-sm"
              />
            ) : (
              <div className="w-48 h-48 bg-cream-200 animate-pulse rounded-lg" />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-cream-100 border border-line">
              <p className="text-ink-muted font-medium">Ticket ID</p>
              <p className="font-mono font-semibold text-ok mt-0.5">{session.ticketId}</p>
            </div>
            <div className="p-3 rounded-lg bg-cream-100 border border-line">
              <p className="text-ink-muted font-medium">Est. Fee</p>
              <p className="font-mono font-semibold text-wine-900 mt-0.5">₹{fee}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="btn btn-primary flex-1 text-sm shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Download PNG Pass</span>
            </button>
            {onNavigate && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate();
                }}
                className="btn btn-gold flex-1 text-sm shadow-sm"
              >
                <span>Navigate to Bay</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
