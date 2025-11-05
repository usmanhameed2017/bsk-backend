import style from './style.module.css';

function ButtonSecondary({ children, type, onClick, title, disabled }) 
{
    return (
        <button className={style.buttonSecondary} type={type} onClick={onClick} title={title} disabled={disabled}>
            {children}
        </button>
    );
}

export default ButtonSecondary;