import { browser } from '$app/env';

export type Theme = 'dark' | 'light';

class ThemeStore {
	current = $state<Theme>('dark');

	initialize(): void {
		if (!browser) return;
		const stored = localStorage.getItem('bw-theme');
		this.current = stored === 'light' ? 'light' : 'dark';
		document.documentElement.dataset.theme = this.current;
	}

	toggle(): void {
		this.current = this.current === 'dark' ? 'light' : 'dark';
		if (browser) {
			localStorage.setItem('bw-theme', this.current);
			document.documentElement.dataset.theme = this.current;
		}
	}
}

export const theme = new ThemeStore();
