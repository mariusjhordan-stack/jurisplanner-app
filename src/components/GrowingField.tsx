import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';

interface GrowingFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Qué hacer con Enter. Si no se indica, envía el formulario. */
  onEnter?: () => void;
}

/** Campo de una sola idea que baja de línea y crece con el texto, en vez de esconderlo. */
export default function GrowingField({ onEnter, className = '', onChange, onKeyDown, ...props }: GrowingFieldProps) {
  const field = useRef<HTMLTextAreaElement>(null);

  // Los navegadores sin «field-sizing» necesitan que se mida el alto.
  useLayoutEffect(() => {
    const node = field.current;
    if (!node || CSS.supports('field-sizing', 'content')) return;
    node.style.height = 'auto';
    node.style.height = `${node.scrollHeight + node.offsetHeight - node.clientHeight}px`;
  }, [props.value]);

  return (
    <textarea
      {...props}
      ref={field}
      rows={1}
      className={`growing-field ${className}`}
      onChange={(event) => {
        const { value } = event.currentTarget;
        // Sigue siendo un título: los saltos de un texto pegado pasan a espacios.
        if (/[\r\n]/.test(value)) event.currentTarget.value = value.replace(/\s*[\r\n]+\s*/g, ' ');
        onChange?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.defaultPrevented) return;
        event.preventDefault();
        if (onEnter) onEnter();
        else if (event.currentTarget.form) event.currentTarget.form.requestSubmit();
        else event.currentTarget.blur();
      }}
    />
  );
}
