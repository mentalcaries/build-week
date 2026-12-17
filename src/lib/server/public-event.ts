import { getDb } from './db/index.js';
import { isServerConfigured } from './env.js';
import { loadPublicEvent } from './events.js';
import { safeErrorMessage } from './log.js';

export async function getPublicEvent() {
	if (isServerConfigured()) {
		try {
			return await loadPublicEvent(getDb());
		} catch (cause) {
			console.error('Could not load the public event:', safeErrorMessage(cause));
		}
	}
	return null;
}
