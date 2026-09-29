import React, { useState } from 'react';
import { Share2, Printer, X, Smartphone, MessageSquare, Check, Copy, Download } from 'lucide-react';

export default function PlantActionBar({ plant, generateTaxonomyText }) {
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(window.location.href);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = window.location.href;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      showToast('Link copied to clipboard!');
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      showToast('Link: ' + window.location.href);
    }
  };

  const downloadTaxonomyRecord = () => {
    const content = generateTaxonomyText();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (plant.name || 'plant').replace(/[^a-zA-Z0-9]/g, '_');
    link.href = url;
    link.download = `${safeName}_Taxonomy_Record.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Taxonomy record downloaded!');
  };

  const shareFileMobileNative = async () => {
    const content = generateTaxonomyText();
    const safeName = (plant.name || 'plant').replace(/[^a-zA-Z0-9]/g, '_');
    const file = new File([content], `${safeName}_Taxonomy_Record.txt`, { type: 'text/plain' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: plant.name,
          text: `Botanical Taxonomy Record: ${plant.name}`
        });
        return;
      } catch (e) { return; }
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: plant.name,
          text: `Botanical Taxonomy Record for ${plant.name}`,
          url: window.location.href
        });
      } catch (e) { }
    } else {
      handleCopyLink();
    }
  };

  const handleWhatsAppShare = () => {
    const text = `🌿 *Botanical Taxonomy Record: ${plant.name}*\n• Common Name: ${plant.commonName || 'N/A'}\n• Sanskrit: ${plant.sanskritName || 'N/A'}\n• Family: ${plant.classification?.family || 'N/A'}\n\nView full profile: ${window.location.href}`;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
  };

  return (
    <>
      {/* Action Buttons Toolbar */}
      <div className="detail-action-bar">
        <button
          className="btn-action-primary"
          onClick={() => setIsShareModalOpen(true)}
          aria-label="Share botanical taxonomy record"
        >
          <Share2 size={16} /> Share Record
        </button>

        <button
          className="btn-action-secondary"
          onClick={() => window.print()}
          aria-label="Print record to A4 PDF"
        >
          <Printer size={16} /> Print (A4)
        </button>
      </div>

      {/* Toast Feedback Notification */}
      {toastMessage && (
        <div className="toast-notification" role="status" aria-live="polite">
          <Check size={16} color="var(--primary-light)" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Share Modal */}
      {isShareModalOpen && (
        <div className="share-modal-overlay" onClick={() => setIsShareModalOpen(false)}>
          <div className="share-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="share-modal-header">
              <div className="share-title-group">
                <Share2 size={22} color="var(--accent-teal)" />
                <h3>Share Taxonomy Record</h3>
              </div>
              <button
                className="btn-modal-close"
                onClick={() => setIsShareModalOpen(false)}
                aria-label="Close share options"
              >
                <X size={20} />
              </button>
            </div>

            <div className="share-options-list">
              <button className="share-option-btn primary-option" onClick={shareFileMobileNative}>
                <Smartphone size={20} color="var(--accent-teal)" />
                <div>
                  <div className="option-title">Share via Mobile Apps</div>
                  <div className="option-desc">Share file directly via WhatsApp, Mail, or Files</div>
                </div>
              </button>

              <button className="share-option-btn" onClick={handleWhatsAppShare}>
                <MessageSquare size={20} color="#25D366" />
                <div>
                  <div className="option-title">Share Summary via WhatsApp</div>
                </div>
              </button>

              <button className="share-option-btn" onClick={handleCopyLink}>
                {copied ? <Check size={20} color="var(--accent-teal)" /> : <Copy size={20} color="var(--primary-light)" />}
                <div>
                  <div className="option-title">{copied ? 'Link Copied!' : 'Copy Web Link'}</div>
                </div>
              </button>

              <button className="share-option-btn" onClick={downloadTaxonomyRecord}>
                <Download size={20} color="var(--accent-teal)" />
                <div>
                  <div className="option-title">Save Text File (.txt)</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
