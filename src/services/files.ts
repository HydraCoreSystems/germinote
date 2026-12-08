import * as ImagePicker from "expo-image-picker";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

/** Keeps a private copy of the photo inside the app, on this phone only. */
export async function pickPhoto(camera: boolean): Promise<string | null> {
  if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return null;
  const options = { mediaTypes: ["images"] as ImagePicker.MediaType[], quality: 0.6 };
  const r = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (r.canceled || !r.assets[0]) return null;
  if (Platform.OS === "web") return r.assets[0].uri;
  const dir = new Directory(Paths.document, "journal");
  if (!dir.exists) dir.create();
  const kept = new File(dir, `${Date.now()}.jpg`);
  await new File(r.assets[0].uri).copy(kept);
  return kept.uri;
}

export async function sharePdf(html: string): Promise<void> {
  if (Platform.OS === "web") { await Print.printAsync({ html }); return; }
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: "application/pdf" });
}
