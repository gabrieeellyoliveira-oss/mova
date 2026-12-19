/** Florzinha de 6 pétalas (a mesma do ícone do mova), na cor do texto. */
export function Petals({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="50" cy="29" rx="15" ry="25" transform={`rotate(${a} 50 50)`} fill="currentColor" />
      ))}
      <circle cx="50" cy="50" r="9" fill="#0C0A0E" />
    </svg>
  )
}

/** Casinha ilustrada (lavanda e sálvia, contorno em tinta) para quando a casa não tem foto. */
export function HouseArt({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 180" role="img" aria-label="Ilustração de uma casa">
      <circle cx="105" cy="90" r="71" fill="#DCD1F4" />
      <circle cx="225" cy="120" r="45" fill="#D2E5C8" />
      <path d="M96 86L157 35L221 86V163H96Z" fill="#FEFCF7" stroke="#0C0A0E" strokeWidth="3" />
      <path d="M82 88L157 24L235 88" fill="none" stroke="#0C0A0E" strokeWidth="6" strokeLinejoin="round" />
      <path d="M133 163V116H167V163" fill="#C3AEEC" stroke="#0C0A0E" strokeWidth="3" />
      <path d="M181 98H207V124H181Z M111 98H129V119H111Z" fill="#A8CA96" stroke="#0C0A0E" strokeWidth="3" />
      <path d="M190 44V22H209V61" fill="#FEFCF7" stroke="#0C0A0E" strokeWidth="3" />
      <path d="M62 163H259" stroke="#0C0A0E" strokeWidth="3" />
      <path d="M247 163V116M247 139Q218 132 230 113Q244 112 247 139M247 128Q274 118 266 101Q248 103 247 128" fill="#A8CA96" stroke="#0C0A0E" strokeWidth="2" />
      <path d="M51 55V75M41 65H61M264 56V70M257 63H271" stroke="#0C0A0E" strokeWidth="2" />
    </svg>
  )
}
