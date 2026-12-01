<p align="center">
  <img src="https://savevault-six.vercel.app/icon-192.png" width="96" alt="Ícone do SaveSync" />
</p>

<h1 align="center">SaveSync</h1>

<p align="center">
  Backup dos saves dos seus jogos de PC, com histórico por jogo e restauração em qualquer computador.
  <br />
  <a href="https://savevault-six.vercel.app"><strong>Abrir o app</strong></a>
</p>

![Tela de login do SaveSync: o nome do app desenhado como um código de barras sendo lido](https://savevault-six.vercel.app/prints/01-login.png)

## O problema

Quem joga no PC perde progresso ao formatar a máquina, trocar de computador ou reinstalar um jogo. Cada jogo guarda os saves num lugar diferente (AppData, Documentos, pasta da Steam…), e quem não é técnico não sabe onde procurar.

## O que o SaveSync faz

- **Biblioteca de jogos com capas.** Cada jogo mostra o histórico de backups como um código de barras: uma barra por cópia, posicionada pela data. Um jogo bem protegido vira um código denso; um jogo sem backup, um campo vazio.
- **Catálogo com ~340 jogos** e os caminhos de save verificados no Windows e no Linux. O app encontra a subpasta certa dentro da pasta que o jogador escolher.
- **Backups em ZIP** com verificação de integridade SHA-256, limite de cópias por jogo e lixeira com recuperação.
- **Nuvem por conta.** Jogos, capas e backups sincronizam com a conta do jogador, então a biblioteca aparece em qualquer PC em que ele entrar.
- **Transferência sem nuvem.** Exporte e importe a biblioteca inteira com um arquivo `.savesync`.

## Prints

Todas as imagens ficam na pasta [`prints/`](prints).

**Biblioteca**: cada jogo com a capa e o histórico de backups em código de barras.

![Biblioteca com capas de jogos e o histórico de backups de cada um em código de barras](https://savevault-six.vercel.app/prints/02-biblioteca.png)

<table>
  <tr>
    <td width="50%">
      <strong>Página do jogo</strong><br />
      Backups do jogo e o botão <em>Sugestões</em>, que mostra onde ele guarda os saves.
    </td>
    <td width="50%">
      <strong>Catálogo</strong><br />
      Busca entre ~340 jogos com os caminhos de save, dentro de Configurações.
    </td>
  </tr>
  <tr>
    <td><img src="https://savevault-six.vercel.app/prints/03-pagina-do-jogo.png" alt="Página do jogo Hades com o histórico em código de barras e o botão Sugestões aberto" /></td>
    <td><img src="https://savevault-six.vercel.app/prints/04-catalogo.png" alt="Aba Catálogo em Configurações mostrando a pasta de saves de um jogo" /></td>
  </tr>
</table>

<p align="center">
  <strong>No celular</strong><br />
  <img src="https://savevault-six.vercel.app/prints/05-login-celular.png" width="300" alt="Tela de login do SaveSync no celular" />
</p>

<sub>Os prints da biblioteca, da página do jogo e do catálogo são da interface real com uma biblioteca de demonstração. As capas pertencem aos respectivos estúdios e editoras.</sub>

## Design

A identidade visual se chama **"Campo de Dados"**: preto puro, linhas brancas de 1px, cantos retos e uma única fonte mono (Azeret Mono). O verde neon aparece só para dizer "salvo na nuvem" ou marcar a ação principal.

O movimento segue a mesma ideia de um código sendo lido:

- no login, uma linha de leitura atravessa o nome do app e pinta de verde o que já leu;
- ao trocar de tela, uma linha de varredura revela o conteúdo da esquerda para a direita;
- as barras de backup de cada jogo "imprimem" a partir da linha de base;
- uma grade discreta no fundo recebe um pulso de luz de tempos em tempos.

Todas as animações respeitam a preferência do sistema por menos movimento. As decisões de design estão documentadas em [DESIGN.md](DESIGN.md).

## Tecnologias

- **React 19** + **TypeScript** + **Vite**
- **Supabase** (Auth, Postgres e Storage) para contas e sincronização, com políticas de acesso por usuário ([migrations](supabase/migrations))
- **IndexedDB** para a biblioteca local, um banco por conta
- **File System Access API** para ler as pastas de saves direto no navegador (Chrome/Edge)
- **fflate** para gerar os ZIPs no navegador
- **Canvas 2D** e **Web Animations API** para as animações, sem bibliotecas de animação
- **PWA** (manifest + service worker) e deploy na **Vercel**

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencha com a URL e a chave publishable do seu projeto Supabase
npm run dev
```

O app abre em `http://127.0.0.1:5180`. Para a nuvem funcionar, aplique as migrations de `supabase/migrations` no seu projeto Supabase.

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Checagem de tipos e build de produção em `dist/` |
| `npm run typecheck` | Só a checagem de tipos |

## Créditos

Os caminhos de save do catálogo usam dados do [Ludusavi Manifest](https://github.com/mtkennerly/ludusavi-manifest) (licença em [public/ludusavi-manifest-license.txt](public/ludusavi-manifest-license.txt)) e do PCGamingWiki.
