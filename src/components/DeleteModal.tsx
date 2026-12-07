import { useEffect, useRef } from 'react';

interface DeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
}

export function DeleteModal({ isOpen, onClose, onConfirm, title }: DeleteModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* Modal Dialog */}
      <div 
        ref={modalRef}
        role="dialog" 
        aria-modal="true" 
        aria-labelledby="modal-title"
        className="relative glass-panel rounded-2xl p-6 w-full max-w-sm animate-in fade-in zoom-in-95 duration-200"
      >
        <h2 id="modal-title" className="text-lg font-semibold mb-2">Delete Chat</h2>
        <p className="text-gray-400 text-sm mb-6">
          Are you sure you want to delete <span className="text-white font-medium">"{title}"</span>? This action cannot be undone.
        </p>
        
        <div className="flex justify-end gap-3">
          <button 
            aria-label="Cancel"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-xl glass-button text-gray-300"
          >
            Cancel
          </button>
          <button 
            aria-label="Delete Chat"
            onClick={onConfirm}
            className="px-4 py-2 text-sm font-medium rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all active:scale-95"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}