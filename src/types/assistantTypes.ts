export type AssistantViewTarget =
  | 'tafel'
  | 'menti'
  | 'kahoot'
  | 'oncoo'
  | 'gruppen'
  | 'sitzplan'
  | 'fokus-video'
  | 'ablage'
  | 'html-werkstatt';

export type AssistantModalTarget =
  | 'quicktools'
  | 'tabletent'
  | 'handbook'
  | 'tour'
  | 'gemini-settings'
  | 'add-link'
  | 'changelog'
  | 'requests'
  | 'install-guide';

export type AssistantCategoryFilter = 'all' | 'kollegium' | 'unterricht' | 'portale';

export type AssistantHtmlGoal = 'einstieg' | 'erarbeitung' | 'uebung' | 'sicherung' | 'orga';

export interface AssistantAttachment {
  id: string;
  name: string;
  kind: 'image' | 'pdf' | 'text';
  mimeType: string;
  sizeBytes: number;
  base64?: string;
  previewDataUrl?: string;
  textContent?: string;
  sourceStorageFileId?: string;
  sourceR2Key?: string;
}

export interface AssistantMessageAttachmentMeta {
  name: string;
  kind: 'image' | 'pdf' | 'text';
  previewDataUrl?: string;
  sourceLabel?: string;
}

export interface StorageSearchHit {
  id: string;
  name: string;
  folderPath: string;
  scope: 'Mein Speicher' | 'Kollegiums-Austausch';
  subject?: string;
  grade?: string;
  extension: string;
  mimeType: string;
  fileSize: number;
  r2Key: string;
  description?: string;
  tags?: string[];
  readableByAi: boolean;
}

export type AssistantAction =
  | {
      type: 'open_view';
      target: AssistantViewTarget;
      label: string;
    }
  | {
      type: 'prefill_kahoot';
      topic: string;
      contextText?: string;
      subject?: string;
      grade?: string;
      label: string;
    }
  | {
      type: 'open_app';
      appId: string;
      label: string;
    }
  | {
      type: 'open_qr';
      appId: string;
      label: string;
    }
  | {
      type: 'filter_portal';
      searchQuery?: string;
      category?: AssistantCategoryFilter;
      label: string;
    }
  | {
      type: 'open_modal';
      modal: AssistantModalTarget;
      label: string;
    }
  | {
      type: 'open_external';
      linkId: string;
      label: string;
    }
  | {
      type: 'attach_storage_file';
      fileId: string;
      followUpPrompt?: string;
      label: string;
    }
  | {
      type: 'send_to_board';
      widgetType: 'text' | 'checklist' | 'image' | 'pdf';
      title: string;
      noteText?: string;
      checklistItems?: string[];
      storageFileId?: string;
      useAttachedImage?: boolean;
      resolvedImageUrl?: string;
      label: string;
    }
  | {
      type: 'prefill_html_werkstatt';
      htmlCode?: string;
      subject?: string;
      topic?: string;
      grade?: string;
      goal?: AssistantHtmlGoal;
      label: string;
    };

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  attachments?: AssistantMessageAttachmentMeta[];
  actions?: AssistantAction[];
  followUps?: string[];
  modelUsed?: string;
  isError?: boolean;
  needsApiKeyConfig?: boolean;
}
