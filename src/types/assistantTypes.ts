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
    };

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  actions?: AssistantAction[];
  followUps?: string[];
  modelUsed?: string;
  isError?: boolean;
  needsApiKeyConfig?: boolean;
}
