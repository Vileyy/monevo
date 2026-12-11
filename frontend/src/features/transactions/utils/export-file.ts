import { File, Paths } from 'expo-file-system';
import { CSV_MIME_TYPE, CSV_UTI } from './export-csv';

/**
 * Writes the CSV into the cache directory and hands it to the system share
 * sheet. The file is the user's to keep; the app never uploads it anywhere.
 *
 * `expo-sharing` is a native module, so it is imported lazily: a dev build
 * that was made before the dependency was added still boots, and only the
 * export action reports the missing module instead of crashing at startup.
 */
export async function saveAndShareCsv(
  fileName: string,
  csv: string,
): Promise<void> {
  const Sharing = await import('expo-sharing');

  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error('Sharing is not available on this device');
  }

  const file = new File(Paths.cache, fileName);
  if (file.exists) {
    file.delete();
  }
  file.create();
  file.write(csv);

  await Sharing.shareAsync(file.uri, {
    mimeType: CSV_MIME_TYPE,
    UTI: CSV_UTI,
    dialogTitle: fileName,
  });
}
