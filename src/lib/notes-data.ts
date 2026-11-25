export const notesContent = {
  label: 'Preview • Concept',
  title: 'Tiga lapisan.',
  panels: [
    {
      marker: '01 / 03 · Pembuka · Top note',
      title: 'Terang',
      description: 'Bergamot, lemon, mint, dan pink pepper. Pembuka citrus yang segar, bersih, dan ringan.',
      model: '/models/notes-top.glb',
      paths: [
        'M145 60 A95 95 0 1 0 227 108 M145 70 A85 85 0 1 0 218 113',
        'M140 145 Q130 112 138 81 Q111 82 94 99 Q109 128 140 145 Z M136 151 Q104 139 85 108 Q71 126 70 148 Q101 158 136 151 Z M136 160 Q101 158 70 159 Q73 182 88 199 Q113 183 136 160 Z M142 164 Q117 191 96 207 Q112 225 137 229 Q147 196 142 164 Z M150 164 Q146 198 148 230 Q172 229 191 215 Q177 184 150 164 Z M157 160 Q181 184 199 208 Q217 192 223 168 Q190 159 157 160 Z M158 151 Q190 160 225 157 Q226 135 214 118 Q185 130 158 151 Z',
        'M158 138 Q155 96 158 53 A98 98 0 0 1 241 101 Q201 120 158 138 Z M165 123 Q166 92 166 68 Q198 70 225 98 Q197 109 165 123 Z',
      ],
    },
    {
      marker: '02 / 03 · Jantung · Middle note',
      title: 'Bersih',
      description: 'Ginger, nutmeg, jasmine, dan dry cedar. Rempah halus dan melati yang bersih di atas karakter kayu kering.',
      model: '/models/notes-middle.glb',
      paths: [
        'M150 150 C116 118 118 62 150 48 C182 62 184 118 150 150 Z M150 150 C184 182 182 238 150 252 C118 238 116 182 150 150 Z',
        'M150 150 C137 105 175 64 204 70 C225 98 200 148 150 150 Z M150 150 C163 195 125 236 96 230 C75 202 100 152 150 150 Z',
        'M150 150 C100 148 75 98 96 70 C125 64 163 105 150 150 Z M150 150 C200 152 225 202 204 230 C175 236 137 195 150 150 Z',
      ],
    },
    {
      marker: '03 / 03 · Dasar · Base note',
      title: 'Elegan',
      description: 'Sandalwood, cedar, amber, labdanum, dan vetiver. Struktur kayu yang hangat, kering, dan elegan.',
      model: '/models/notes-base.glb',
      paths: [
        'M152 40 C210 42 259 84 260 145 C262 205 214 257 152 260 C88 262 41 215 39 154 C37 91 88 37 152 40 Z',
        'M155 69 C201 72 234 109 229 154 C225 201 194 232 148 229 C102 226 68 193 73 147 C77 102 111 65 155 69 Z M159 85 C197 88 219 116 216 153 C213 190 185 216 150 213 C112 210 83 183 87 146 C90 112 123 80 159 85 Z',
        'M155 102 C184 104 205 126 201 155 C198 184 177 201 148 199 C119 196 98 175 103 147 C107 119 126 98 155 102 Z M152 121 C170 119 185 134 184 151 C183 169 169 182 151 180 C133 178 120 167 122 150 C124 133 136 123 152 121 Z M228 208 L211 198 L201 201 L185 187',
      ],
    },
  ],
} as const;
