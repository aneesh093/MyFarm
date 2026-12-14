export function FormError({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      {error}
    </p>
  );
}

export function Notice({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p role="status" className="mb-6 rounded-xl border border-leaf-200 bg-leaf-50 px-4 py-3 text-sm font-medium text-leaf-800">
      {text}
    </p>
  );
}
