const Card = ({ children, className = '', hover = true, ...props }) => {
    return (
        <div
            className={`card ${hover ? 'hover:shadow-xl hover:-translate-y-1 transform' : ''} ${className}`}
            {...props}
        >
            {children}
        </div>
    );
};

export default Card;
