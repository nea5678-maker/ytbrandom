"use client";

import { Chip, Group, ScrollArea } from "@mantine/core";
import { CATEGORIES } from "@/lib/categories";

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export function CategoryFilter({ value, onChange }: Props) {
  return (
    <ScrollArea type="scroll" offsetScrollbars scrollbarSize={4}>
      <Chip.Group multiple={false} value={value} onChange={onChange}>
        <Group gap="xs" wrap="nowrap" py={4}>
          {CATEGORIES.map((cat) => (
            <Chip key={cat.id} value={cat.id} variant="filled" size="sm">
              {cat.emoji} {cat.label}
            </Chip>
          ))}
        </Group>
      </Chip.Group>
    </ScrollArea>
  );
}
