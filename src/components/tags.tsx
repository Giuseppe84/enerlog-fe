import { Button } from "@/components/ui/button";
import type { TagItem } from "@/types/client";


type Props = {
  tags: TagItem[];
};

export function TagButtons({ tags }: Props) {
  return (
    <div className="flex gap-2 flex-wrap">
      {tags.map((item) => (
        <Button
          key={item.tag.id}
          style={{
            backgroundColor: item.tag.color,
            color: item.tag.color === "#FFFFFF" ? "#000000" : "#FFFFFF",
          }}
          size="xs"
          variant="outline"
          className="rounded-full "
        >
          {item.tag.name}
        </Button>
      ))}
    </div>
  );
}