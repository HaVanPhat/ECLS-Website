type ProductImageProps = {
  imageUrl: string | null
  name: string
}

export default function ProductImage({ imageUrl, name }: ProductImageProps) {
  if (!imageUrl) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-md bg-gray-100 text-gray-500">
        Chưa có ảnh
      </div>
    )
  }

  // object-contain để thấy trọn sản phẩm, dù ảnh vuông hay ảnh ngang.
  return <img src={imageUrl} alt={name} className="aspect-square w-full rounded-md bg-white object-contain" />
}
