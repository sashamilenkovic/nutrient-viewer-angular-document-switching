import { AfterViewInit, Component, ElementRef, signal, viewChild } from '@angular/core';

/**
 * Switching documents while a previous load may still be in flight.
 *
 * The whole pattern is one rule: call `NutrientViewer.unload(container)` before
 * each `NutrientViewer.load()`. `unload()` cancels a load that is still in
 * flight and tears down a previously-rendered instance, so the next `load()`
 * always starts from a clean slate, even mid-download or mid-conversion.
 *
 * Note: when `unload()` cancels an in-flight load, that load's promise simply
 * never settles. That is expected. Don't block navigation waiting on it.
 */

type DocItem = {
  id: string;
  label: string;
  url: string;
  note: string;
  linearized?: boolean;
};

type LogEntry = {
  time: string;
  message: string;
  kind: 'info' | 'ok' | 'error';
};

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements AfterViewInit {
  private readonly viewerContainer = viewChild.required<ElementRef<HTMLElement>>('viewer');

  protected readonly documents: DocItem[] = [
    {
      id: 'journal',
      label: 'Journal-Article.pdf',
      url: '/docs/Journal-Article.pdf',
      note: '60 MB · 85-page linearized (Fast Web View)',
      linearized: true,
    },
    {
      id: 'flex',
      label: 'Learning_Flex_4.pdf',
      url: '/docs/Learning_Flex_4.pdf',
      note: '19 MB · 478-page linearized book',
      linearized: true,
    },
    {
      id: 'hacker-monthly',
      label: 'Hacker_Monthly.pdf',
      url: '/docs/Hacker_Monthly.pdf',
      note: '5 MB · linearized magazine',
      linearized: true,
    },
    {
      id: 'docx',
      label: 'Paper.docx',
      url: '/docs/Paper.docx',
      note: 'Word · GdPicture conversion',
    },
    {
      id: 'pptx',
      label: 'Slides.pptx',
      url: '/docs/Slides.pptx',
      note: 'PowerPoint · GdPicture conversion',
    },
    {
      id: 'xlsx',
      label: 'Chart.xlsx',
      url: '/docs/Chart.xlsx',
      note: 'Excel · GdPicture conversion',
    },
  ];

  protected readonly activeId = signal<string | null>(null);
  protected readonly log = signal<LogEntry[]>([]);

  ngAfterViewInit(): void {
    // Open the first document on startup.
    void this.openDocument(this.documents[0]);
  }

  protected async openDocument(doc: DocItem): Promise<void> {
    this.activeId.set(doc.id);
    this.addLog(`▶ loading ${doc.label}`);

    const container = this.viewerContainer().nativeElement;

    // Cancel any in-flight load and tear down the current instance. Safe to
    // call even when nothing is mounted yet (it's a no-op then).
    NutrientViewer.unload(container);

    try {
      await NutrientViewer.load({
        container,
        document: doc.url,
        allowLinearizedLoading: doc.linearized ?? false,
      });
      this.addLog(`✓ rendered ${doc.label}`, 'ok');
    } catch (error) {
      this.addLog(`⚠ error ${doc.label}: ${String(error)}`, 'error');
      console.error(error);
    }
  }

  protected clearLog(): void {
    this.log.set([]);
  }

  private addLog(message: string, kind: LogEntry['kind'] = 'info'): void {
    const time = new Date().toLocaleTimeString([], { hour12: false });
    this.log.update((entries) => [{ time, message, kind }, ...entries]);
  }
}
