export const splitList = (value: string) => [
  ...new Set(
    value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  ),
];
export function readUpload(file: File, max: number) {
  if (file.size > max)
    return Promise.reject(
      new Error("Choose a file smaller than " + Math.round(max / 1024) + " KB."),
    );
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}
