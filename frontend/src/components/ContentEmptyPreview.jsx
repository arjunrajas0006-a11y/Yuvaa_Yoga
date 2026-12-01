export default function ContentEmptyPreview({ image, message }) {
  return (
    <div className="content-empty-preview" role="status">
      <img src={image} alt="" loading="lazy" decoding="async" />
      <div className="content-empty-preview-copy">
        <p className="eyebrow">Decorative preview</p>
        <p>{message}</p>
      </div>
    </div>
  );
}
