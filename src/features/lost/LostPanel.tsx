import type { LostInfo } from './lostInfo'
import { Callout } from '../../ui/Callout'

export function LostPanel({ info, onRun }: { info: LostInfo; onRun(cmd: string): void }) {
  return (
    <div className="space-y-5 text-[16px]">
      <p className="text-muted">Pas de panique : se perdre fait partie du métier. Voici où tu en es.</p>

      <section>
        <h3 className="font-mono text-xs tracking-wider text-cyan uppercase">Où suis-je ?</h3>
        <p className="mt-1">
          Dans le dossier <code className="font-mono text-phos">{info.cwd}</code>
          {info.cwd === info.home && ' — c\'est ton dossier personnel (~).'}
        </p>
      </section>

      <section>
        <h3 className="font-mono text-xs tracking-wider text-cyan uppercase">Qui suis-je ?</h3>
        <p className="mt-1">
          Tu agis en tant que <code className={`font-mono ${info.isRoot ? 'text-danger' : 'text-phos'}`}>{info.user}</code>
          {info.isRoot ? ' : l\'administrateur, tous les droits. Prudence.' : '. Tes droits sont ceux de ce compte.'}
        </p>
      </section>

      <section>
        <h3 className="font-mono text-xs tracking-wider text-cyan uppercase">Qu'y a-t-il ici ?</h3>
        {info.here === null ? (
          <p className="mt-1">Tu n'as pas le droit de lister ce dossier.</p>
        ) : info.here.length === 0 ? (
          <p className="mt-1">Rien de visible. Il y a peut-être des fichiers cachés : essaie <code className="font-mono text-cyan">ls -a</code>.</p>
        ) : (
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {info.here.map((f) => (
              <li key={f.name} className={`rounded-md border border-line px-2 py-0.5 font-mono text-sm ${f.dir ? 'text-cyan' : ''}`}>
                {f.name}
                {f.dir ? '/' : ''}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-1 text-[14px] text-muted">Les noms en bleu finissant par / sont des dossiers. Les fichiers cachés n'apparaissent pas ici.</p>
      </section>

      {info.objective && (
        <section>
          <h3 className="font-mono text-xs tracking-wider text-cyan uppercase">Ce qu'on te demande</h3>
          <p className="mt-1">{info.objective.goal}</p>
          <div className="mt-3">
            <Callout kind="retenir">Piste : {info.objective.idea}</Callout>
          </div>
        </section>
      )}

      <section>
        <h3 className="font-mono text-xs tracking-wider text-cyan uppercase">Les 3 commandes pour se repérer</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {['pwd', 'whoami', 'ls'].map((c) => (
            <button key={c} type="button" onClick={() => onRun(c)} className="min-h-11 rounded-lg border border-phos/40 px-4 font-mono text-phos hover:bg-phos/10">
              {c}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[14px] text-muted">pwd = où je suis · whoami = qui je suis · ls = ce qu'il y a ici. Et `cd` tout seul te ramène chez toi.</p>
      </section>
    </div>
  )
}
